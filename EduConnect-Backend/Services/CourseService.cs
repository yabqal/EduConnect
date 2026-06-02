using System.ComponentModel.DataAnnotations;
using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Exceptions;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Services;

public class CourseService : ICourseService
{
    private readonly ICourseRepository _courseRepository;
    private readonly IFileStorageService _fileStorageService;
    private readonly PgDbContext _context;

    public CourseService(ICourseRepository courseRepository, IFileStorageService fileStorageService, PgDbContext context)
    {
        _courseRepository = courseRepository;
        _fileStorageService = fileStorageService;
        _context = context;
    }

    // ===================== COURSE =====================

    public async Task<Course> CreateCourseAsync(CreateCourseDto course, Guid userId, UserRole role)
    {
        if (string.IsNullOrWhiteSpace(course.Title))
            throw new ValidationException("Course title is required.");

        if (course.Price < 0)
            throw new ValidationException("Course price cannot be negative.");

        await RequireValidCategoryAsync(course.Category);

        if (role != UserRole.Instructor && role != UserRole.Institution && role != UserRole.Admin)
            throw new UnauthorizedAccessException("Only admins, instructors, or institutions can create courses.");

        Guid? institutionId;
        Guid ownerUserId;
        Guid? courseInstructorId = null;
        string? thumbnailUrl = null;

        if (course.Thumbnail is not null)
        {
            if (string.IsNullOrWhiteSpace(course.Thumbnail.ContentType) || !course.Thumbnail.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
                throw new ValidationException("Thumbnail must be an image file.");

            var stored = await _fileStorageService.SaveFileAsync(course.Thumbnail, "course-thumbnails");
            thumbnailUrl = $"/course-thumbnails/{stored.contentUrl}";
        }

        if (role == UserRole.Admin)
        {
            if (!course.InstitutionId.HasValue)
                throw new ValidationException("InstitutionId is required when an admin creates a course.");

            var institutionProfile = await _context.InstitutionProfiles
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProfileId == course.InstitutionId.Value);

            if (institutionProfile == null)
                throw new NotFoundException("Institution not found.");

            if (institutionProfile.Status != InstitutionStatus.Verified)
                throw new InvalidOperationException("Courses can only be created under verified institutions.");

            institutionId = institutionProfile.ProfileId;

            if (course.OwnerInstructorId.HasValue)
            {
                var instructor = await _context.Users
                    .AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Id == course.OwnerInstructorId.Value);

                if (instructor == null || instructor.Role != UserRole.Instructor)
                    throw new NotFoundException("Owner instructor not found.");

                if (instructor.InstitutionProfileId != institutionProfile.ProfileId
                    || instructor.Verified != InstitutionStatus.Verified)
                    throw new InvalidOperationException("Owner instructor must be verified and belong to the institution.");

                ownerUserId = instructor.Id;
                courseInstructorId = instructor.Id;
            }
            else
            {
                ownerUserId = institutionProfile.UserId;
            }
        }
        else if (role == UserRole.Institution)
        {
            var profile = await _context.InstitutionProfiles
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.UserId == userId);

            if (profile == null)
                throw new InvalidOperationException("Institution profile not found.");

            if (profile.Status != InstitutionStatus.Verified)
                throw new InvalidOperationException("Institution must be verified before creating courses.");

            institutionId = profile.ProfileId;
            ownerUserId = userId;
        }
        else
        {
            await EnsureInstructorCanCreateCoursesAsync(userId);

            var instructor = await _context.Users
                .AsNoTracking()
                .FirstAsync(u => u.Id == userId);

            if (course.InstitutionId.HasValue && course.InstitutionId != instructor.InstitutionProfileId)
                throw new ValidationException("Instructors cannot assign a different institution.");

            institutionId = instructor.InstitutionProfileId;
            ownerUserId = userId;
            courseInstructorId = userId;
        }

        var newCourse = new Course
        {
            Title = course.Title,
            Description = course.Description,
            Category = course.Category,
            Mode = course.Mode,
            Price = course.Price,
            CourseStatus = course.CourseStatus == default ? CourseStatus.Draft : course.CourseStatus,
            Level = course.Level,
            ThumbnailUrl = thumbnailUrl,
            PrerequisiteCourseId = course.PrerequisiteCourseId,
            InstitutionId = institutionId,
            OwnerUserId = ownerUserId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _courseRepository.AddCourseAsync(newCourse);

        if (courseInstructorId.HasValue)
        {
            _context.CourseInstructors.Add(new CourseInstructor
            {
                CourseId = newCourse.CourseId,
                InstructorId = courseInstructorId.Value,
                Role = "Owner",
                CreatedAt = DateTime.UtcNow
            });
            await _context.SaveChangesAsync();
        }

        return newCourse;
    }

    public async Task<Course?> GetCourseByIdAsync(Guid courseId)
    {
        Course ? course = await _courseRepository.GetCourseByIdAsync(courseId);

        if(course == null)
            throw new NotFoundException($"Course with id: {courseId} not found.");

        if (course.CourseStatus == CourseStatus.Deleted)
            throw new NotFoundException("Course not found.");

        return course;
    }

    public async Task<IEnumerable<Course>> GetAllCoursesAsync()
        => await _courseRepository.GetAllCoursesAsync();

    public async Task<PagedResult<Course>> SearchCoursesAsync(CourseSearchParams p)
    {
        var query = _context.Courses.AsQueryable();

        if (!string.IsNullOrWhiteSpace(p.Query))
            query = query.Where(c =>
                c.Title.Contains(p.Query) ||
                c.Description.Contains(p.Query) ||
                c.Category.Contains(p.Query));

        if (!string.IsNullOrWhiteSpace(p.Category))
            query = query.Where(c => c.Category == p.Category);

        if (!string.IsNullOrWhiteSpace(p.Mode))
            query = query.Where(c => c.Mode.ToString() == p.Mode);

        if (!string.IsNullOrWhiteSpace(p.Level))
            query = query.Where(c => c.Level == p.Level);

        if (p.MinPrice.HasValue)
            query = query.Where(c => c.Price >= p.MinPrice.Value);

        if (p.MaxPrice.HasValue)
            query = query.Where(c => c.Price <= p.MaxPrice.Value);

        query = query.Where(c => c.CourseStatus == CourseStatus.Published);

        var totalCount = await query.CountAsync();
        List<Course> items;

        if (totalCount == 0 && !string.IsNullOrWhiteSpace(p.Query))
            items = await GetFeaturedCoursesInternalAsync(p.PageSize);
        else
        {
            items = await query
                .OrderByDescending(c => c.CreatedAt)
                .Skip((p.Page - 1) * p.PageSize)
                .Take(p.PageSize)
                .ToListAsync();
        }

        return PagedResult<Course>.Create(items, totalCount == 0 && items.Count > 0 ? items.Count : totalCount, p.Page, p.PageSize);
    }

    public async Task<IEnumerable<Course>> GetFeaturedCoursesAsync(int count = 6)
        => await GetFeaturedCoursesInternalAsync(count);

    public async Task<Course> PublishCourseAsync(Guid courseId, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId)
            ?? throw new NotFoundException("Course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        await using var transaction = await _context.Database.BeginTransactionAsync();

        try
        {
            course.CourseStatus = CourseStatus.Published;
            course.UpdatedAt = DateTime.UtcNow;

            var modules = await _context.Modules
                .Where(m => m.CourseId == courseId)
                .ToListAsync();

            foreach (var module in modules)
            {
                module.ModuleStatus = ModuleStatus.Published;
                module.UpdatedAt = DateTime.UtcNow;
            }

            var moduleIds = modules.Select(m => m.ModuleId).ToList();

            var lessons = await _context.Lessons
                .Where(l => moduleIds.Contains(l.ModuleId))
                .ToListAsync();

            foreach (var lesson in lessons)
            {
                lesson.LessonStatus = LessonStatus.Published;
                lesson.UpdatedAt = DateTime.UtcNow;
            }

            var lessonIds = lessons.Select(l => l.LessonId).ToList();

            var materials = await _context.Materials
                .Where(m => lessonIds.Contains(m.LessonId))
                .ToListAsync();

            foreach (var material in materials)
            {
                if (material.MaterialStatus != MaterialStatus.Deleted)
                {
                    material.MaterialStatus = MaterialStatus.Published;
                    material.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return course;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<Course> UnpublishCourseAsync(Guid courseId, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId)
            ?? throw new NotFoundException("Course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        await using var transaction = await _context.Database.BeginTransactionAsync();

        try
        {
            course.CourseStatus = CourseStatus.Draft;
            course.UpdatedAt = DateTime.UtcNow;

            var modules = await _context.Modules
                .Where(m => m.CourseId == courseId)
                .ToListAsync();

            foreach (var module in modules)
            {
                module.ModuleStatus = ModuleStatus.Draft;
                module.UpdatedAt = DateTime.UtcNow;
            }

            var moduleIds = modules.Select(m => m.ModuleId).ToList();

            var lessons = await _context.Lessons
                .Where(l => moduleIds.Contains(l.ModuleId))
                .ToListAsync();

            foreach (var lesson in lessons)
            {
                lesson.LessonStatus = LessonStatus.Draft;
                lesson.UpdatedAt = DateTime.UtcNow;
            }

            var lessonIds = lessons.Select(l => l.LessonId).ToList();

            var materials = await _context.Materials
                .Where(m => lessonIds.Contains(m.LessonId))
                .ToListAsync();

            foreach (var material in materials)
            {
                if (material.MaterialStatus != MaterialStatus.Deleted)
                {
                    material.MaterialStatus = MaterialStatus.Draft;
                    material.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return course;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<Course> UpdateCourseThumbnailAsync(Guid courseId, UpdateCourseThumbnailDto dto, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId)
            ?? throw new NotFoundException("Course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        if (dto.RemoveThumbnail)
        {
            course.ThumbnailUrl = null;
        }
        else if (dto.Thumbnail is not null)
        {
            if (string.IsNullOrWhiteSpace(dto.Thumbnail.ContentType) || !dto.Thumbnail.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
                throw new ValidationException("Thumbnail must be an image file.");

            var stored = await _fileStorageService.SaveFileAsync(dto.Thumbnail, "course-thumbnails");
            course.ThumbnailUrl = $"/course-thumbnails/{stored.contentUrl}";
        }
        else
        {
            throw new ValidationException("Provide a thumbnail file or set RemoveThumbnail=true.");
        }

        course.UpdatedAt = DateTime.UtcNow;
        await _courseRepository.UpdateCourseAsync(course);
        return course;
    }

    private async Task<List<Course>> GetFeaturedCoursesInternalAsync(int count)
    {
        return await _context.Courses
            .Where(c => c.CourseStatus == CourseStatus.Published)
            .OrderByDescending(c => c.CreatedAt)
            .Take(count)
            .ToListAsync();
    }

    public async Task<Course> UpdateCourseAsync(Guid courseId, UpdateCourseDto dto, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId);
        if (course == null)
            throw new NotFoundException("Course not found.");

        if (dto.Category != null)
            await RequireValidCategoryAsync(dto.Category);

        await EnsureCourseOwnershipAsync(course, userId, role);

        course.Title = dto.Title ?? course.Title;
        course.Description = dto.Description ?? course.Description;
        course.Price = dto.Price ?? course.Price;
        course.Category = dto.Category ?? course.Category;
        course.Mode = dto.Mode ?? course.Mode;
        course.CourseStatus = dto.CourseStatus ?? course.CourseStatus;
        course.Level = dto.Level ?? course.Level;
        course.PrerequisiteCourseId = dto.PrerequisiteCourseId ?? course.PrerequisiteCourseId;
        if (dto.InstitutionId.HasValue)
        {
            if (role != UserRole.Institution)
                throw new UnauthorizedAccessException("Only institutions can change institution ownership.");

            var profile = await _context.InstitutionProfiles
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.UserId == userId);

            if (profile == null || profile.ProfileId != dto.InstitutionId.Value)
                throw new UnauthorizedAccessException("Institution profile mismatch.");

            course.InstitutionId = dto.InstitutionId.Value;
        }
        course.UpdatedAt = DateTime.UtcNow;

        await _courseRepository.UpdateCourseAsync(course);
        return course;
    }

    public async Task<CourseInstructorDto> AddInstructorToCourseAsync(Guid courseId, AddCourseInstructorDto dto, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId);
        if (course == null)
            throw new NotFoundException("Course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        var instructor = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == dto.InstructorId);

        if (instructor == null || instructor.Role != UserRole.Instructor)
            throw new ValidationException("Instructor not found.");

        if (!instructor.IsActive)
            throw new ValidationException("Instructor account is inactive.");

        var exists = await _context.CourseInstructors
            .AsNoTracking()
            .AnyAsync(ci => ci.CourseId == courseId && ci.InstructorId == dto.InstructorId);

        if (exists)
            throw new ValidationException("Instructor already assigned to this course.");

        var mapping = new CourseInstructor
        {
            CourseId = courseId,
            InstructorId = dto.InstructorId,
            Role = string.IsNullOrWhiteSpace(dto.Role) ? "Instructor" : dto.Role.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _context.CourseInstructors.Add(mapping);
        await _context.SaveChangesAsync();

        return new CourseInstructorDto
        {
            InstructorId = instructor.Id,
            FullName = instructor.FullName,
            Email = instructor.Email,
            Role = mapping.Role
        };
    }

    public async Task<IEnumerable<CourseInstructorDto>> GetCourseInstructorsAsync(Guid courseId, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId);
        if (course == null)
            throw new NotFoundException("Course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        var result = await (from ci in _context.CourseInstructors.AsNoTracking()
                            join u in _context.Users.AsNoTracking() on ci.InstructorId equals u.Id
                            where ci.CourseId == courseId
                            select new CourseInstructorDto
                            {
                                InstructorId = u.Id,
                                FullName = u.FullName,
                                Email = u.Email,
                                Role = ci.Role
                            })
            .ToListAsync();

        return result;
    }

    public async Task RemoveCourseInstructorAsync(Guid courseId, Guid instructorId, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId);
        if (course == null)
            throw new NotFoundException("Course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        if (course.OwnerUserId.HasValue && course.OwnerUserId.Value == instructorId)
            throw new ValidationException("Cannot remove the course owner.");

        var mapping = await _context.CourseInstructors
            .FirstOrDefaultAsync(ci => ci.CourseId == courseId && ci.InstructorId == instructorId);

        if (mapping == null)
            throw new NotFoundException("Instructor assignment not found.");

        _context.CourseInstructors.Remove(mapping);
        await _context.SaveChangesAsync();
    }

    // ===================== MODULE =====================

    public async Task<Module> CreateModuleAsync(CreateModuleDto createModuleDto, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(createModuleDto.CourseId);

        if (course == null)
            throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        Module newModule = new Module
        {
            CourseId = createModuleDto.CourseId,
            Title = createModuleDto.Title,
            Description = createModuleDto.Description,
            OrderIndex = createModuleDto.OrderIndex,
            ModuleStatus = createModuleDto.ModuleStatus,
            CreatedAt = DateTime.UtcNow
        };

        await _courseRepository.AddModuleAsync(newModule);
        return newModule;
    }

    public async Task<IEnumerable<Module>> GetModulesByCourseIdAsync(Guid courseId)
    {
        return await _courseRepository.GetModulesByCourseIdAsync(courseId);
    }

    public async Task<Module> UpdateModuleAsync(Guid moduleId, UpdateModuleDto dto, Guid userId, UserRole role)
    {
        var module = await _courseRepository.GetModuleByIdAsync(moduleId);
        if (module == null)
            throw new NotFoundException("Module not found.");

        var course = await _courseRepository.GetCourseByIdAsync(module.CourseId);
        if (course == null)
            throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        module.Title = dto.Title ?? module.Title;
        module.Description = dto.Description ?? module.Description;
        module.ModuleStatus = dto.ModuleStatus ?? module.ModuleStatus;
        module.UpdatedAt = DateTime.UtcNow;

        await _courseRepository.UpdateModuleAsync(module);
        return module;
    }

    public async Task ReorderModulesAsync(Guid courseId, ReorderDto dto, Guid userId, UserRole role)
    {
        await RequireCourseOwnershipByIdAsync(courseId, userId, role);

        var modules = (await _courseRepository
            .GetModulesForUpdateAsync(courseId))
            .ToList();

        if (modules.Count != dto.OrderedIds.Count)
            throw new ValidationException("Mismatch in module count.");

        for (int i = 0; i < dto.OrderedIds.Count; i++)
        {
            var module = modules.FirstOrDefault(m => m.ModuleId == dto.OrderedIds[i]);
            if (module == null)
                throw new ValidationException("Invalid module ID.");

            module.OrderIndex = i;
            module.UpdatedAt = DateTime.UtcNow;
        }

        await _courseRepository.SaveChangesAsync();
    }

    // ===================== LESSON =====================

    public async Task<Lesson> CreateLessonAsync(CreateLessonDto createLessonDto, Guid userId, UserRole role)
    {
        var module = await _courseRepository.GetModuleByIdAsync(createLessonDto.ModuleId);

        if(module == null)
            throw new NotFoundException("Parent module not found!");

        var course = await _courseRepository.GetCourseByIdAsync(module.CourseId);
        if (course == null)
            throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        Lesson newLesson = new Lesson
        {
            ModuleId = createLessonDto.ModuleId,
            Title = createLessonDto.Title,
            Summary = createLessonDto.Summary,
            OrderIndex = createLessonDto.OrderIndex,
            LessonStatus = createLessonDto.LessonStatus,
            CreatedAt = DateTime.UtcNow
        };

        await _courseRepository.AddLessonAsync(newLesson);
        return newLesson;
    }

    public async Task<IEnumerable<Lesson>> GetLessonsByModuleIdAsync(Guid moduleId)
    {
        return await _courseRepository.GetLessonsByModuleIdAsync(moduleId);
    }

    public async Task<Lesson> UpdateLessonAsync(Guid lessonId, UpdateLessonDto dto, Guid userId, UserRole role)
    {
        var lesson = await _courseRepository.GetLessonByIdAsync(lessonId);
        if (lesson == null)
            throw new NotFoundException("Lesson not found.");

        var module = await _courseRepository.GetModuleByIdAsync(lesson.ModuleId);
        if (module == null)
            throw new NotFoundException("Parent module not found.");

        var course = await _courseRepository.GetCourseByIdAsync(module.CourseId);
        if (course == null)
            throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        lesson.Title = dto.Title ?? lesson.Title;
        lesson.Summary = dto.Summary ?? lesson.Summary;
        lesson.LessonStatus = dto.LessonStatus ?? lesson.LessonStatus;
        lesson.UpdatedAt = DateTime.UtcNow;

        await _courseRepository.UpdateLessonAsync(lesson);
        return lesson;
    }

    public async Task ReorderLessonsAsync(Guid moduleId, ReorderDto dto, Guid userId, UserRole role)
    {
        var module = await _courseRepository.GetModuleByIdAsync(moduleId);
        if (module == null)
            throw new NotFoundException("Parent module not found.");

        var course = await _courseRepository.GetCourseByIdAsync(module.CourseId);
        if (course == null)
            throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        var lessons = (await _courseRepository
            .GetLessonsForUpdateAsync(moduleId))
            .ToList();

        for (int i = 0; i < dto.OrderedIds.Count; i++)
        {
            var lesson = lessons.First(l => l.LessonId == dto.OrderedIds[i]);
            lesson.OrderIndex = i;
            lesson.UpdatedAt = DateTime.UtcNow;
        }

        await _courseRepository.SaveChangesAsync();
    }

    // ===================== MATERIAL =====================

    public async Task<Material> CreateMaterialAsync(CreateMaterialDto dto, Guid userId, UserRole role)
    {
        var lesson = await _courseRepository.GetLessonByIdAsync(dto.LessonId);

        if (lesson == null)
            throw new NotFoundException("Parent lesson not found.");

        var module = await _courseRepository.GetModuleByIdAsync(lesson.ModuleId);
        if (module == null)
            throw new NotFoundException("Parent module not found.");

        var course = await _courseRepository.GetCourseByIdAsync(module.CourseId);
        if (course == null)
            throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        var material = new Material
        {
            MaterialId = Guid.NewGuid(),
            LessonId = dto.LessonId,
            MaterialType = dto.MaterialType,
            Description = dto.Description,
            OrderIndex = dto.OrderIndex,
            CreatedAt = DateTime.UtcNow,
            MaterialStatus = MaterialStatus.Draft
        };

        // ================= TEXT MATERIAL =================
        if (dto.MaterialType == MaterialType.Article || dto.MaterialType == MaterialType.ExternalLink || dto.MaterialType == MaterialType.YouTubeVideo)
        {
            if (string.IsNullOrWhiteSpace(dto.TextContent))
                throw new ValidationException("Text content is required for text material.");

            material.TextContent = dto.TextContent;
        }
        // ================= FILE MATERIAL =================
        else
        {
            if (dto.File == null || dto.File.Length == 0)
                throw new ValidationException("File is required for non-text material.");

            ValidateMaterialFile(dto.File, dto.MaterialType);

            var fileHash = await ComputeFileHashAsync(dto.File);
            var existing = await _context.Materials
                .FirstOrDefaultAsync(m =>
                    m.LessonId == dto.LessonId &&
                    m.FileHash == fileHash);

            if (existing != null)
            {
                if (existing.MaterialStatus == MaterialStatus.Deleted)
                {
                    existing.MaterialStatus = MaterialStatus.Draft;
                    existing.DeletedAt = null;
                    existing.Description = dto.Description;
                    existing.OrderIndex = dto.OrderIndex;
                    existing.UpdatedAt = DateTime.UtcNow;
                    await _courseRepository.UpdateMaterialAsync(existing);
                    return existing;
                }
                else
                {
                    throw new ValidationException("This material already exists for the lesson.");
                }
            }

            var folderName = GetFolderName(dto.MaterialType);

            var (contentUrl, fileName, fileSize, mimeType)
                = await _fileStorageService.SaveFileAsync(dto.File, folderName);

            material.ContentUrl = contentUrl;
            material.FileName = fileName;
            material.FileSize = fileSize;
            material.MimeType = mimeType;
            material.FileHash = fileHash;
        }

        await _courseRepository.AddMaterialAsync(material);

        return material;
    }

    private string GetFolderName(MaterialType type)
    {
        return type switch
        {
            MaterialType.Video => "videos",
            MaterialType.Image => "images",
            MaterialType.File => "documents",
            // MaterialType.Quiz => "documents",
            _ => "others"
        };
    }

    public async Task<IEnumerable<Material>> GetMaterialsByLessonIdAsync(Guid lessonId, Guid? learnerId = null, UserRole? role = null)
    {
        if (role == UserRole.Learner && learnerId.HasValue)
        {
            var lesson = await _courseRepository.GetLessonByIdAsync(lessonId)
                ?? throw new NotFoundException("Lesson not found.");
            var module = await _courseRepository.GetModuleByIdAsync(lesson.ModuleId)
                ?? throw new NotFoundException("Module not found.");
            var enrollment = await _context.Enrollments
                .AsNoTracking()
                .FirstOrDefaultAsync(e => e.LearnerId == learnerId.Value && e.CourseId == module.CourseId);
            if (enrollment == null || enrollment.EnrollmentStatus is not (EnrollmentStatus.Active or EnrollmentStatus.InProgress or EnrollmentStatus.Completed))
                throw new UnauthorizedAccessException("Enroll in this course to access materials.");
        }

        var materials = await _courseRepository.GetMaterialsByLessonIdAsync(lessonId);
        return materials.Where(m => m.MaterialStatus != MaterialStatus.Deleted);
    }

    private static void ValidateMaterialFile(IFormFile file, MaterialType materialType)
    {
        const long maxBytes = 50 * 1024 * 1024;
        if (file.Length > maxBytes)
            throw new ValidationException("File exceeds maximum size of 50 MB.");

        var allowedByType = materialType switch
        {
            MaterialType.Video => new[] { "video/mp4", "video/webm" },
            MaterialType.Image => new[] { "image/jpeg", "image/png", "image/webp" },
            MaterialType.File => new[]
            {
                "application/pdf",
                "application/msword",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "application/vnd.ms-powerpoint",
                "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            },
            // MaterialType.Quiz => new[] { "application/pdf" },
            _ => Array.Empty<string>()
        };

        if (allowedByType.Length == 0)
            throw new ValidationException("Unsupported material type for file upload.");

        if (!allowedByType.Contains(file.ContentType, StringComparer.OrdinalIgnoreCase))
            throw new ValidationException("File type does not match the selected material type.");
    }

    public async Task<Material> UpdateMaterialAsync(Guid materialId, UpdateMaterialDto dto, Guid userId, UserRole role)
    {
        var material = await _courseRepository.GetMaterialForUpdateByIdAsync(materialId);

        if (material == null)
            throw new NotFoundException("Material not found.");

        var lesson = await _courseRepository.GetLessonByIdAsync(material.LessonId);
        if (lesson == null)
            throw new NotFoundException("Parent lesson not found.");

        var module = await _courseRepository.GetModuleByIdAsync(lesson.ModuleId);
        if (module == null)
            throw new NotFoundException("Parent module not found.");

        var course = await _courseRepository.GetCourseByIdAsync(module.CourseId);
        if (course == null)
            throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        material.Description = dto.Description ?? material.Description;
        material.MaterialStatus = dto.MaterialStatus ?? material.MaterialStatus;

        if (material.MaterialType == MaterialType.Article)
        {
            material.TextContent = dto.TextContent ?? material.TextContent;
        }
        else if (dto.File != null)
        {
            ValidateMaterialFile(dto.File, material.MaterialType);

            var folderName = GetFolderName(material.MaterialType);
            var (contentUrl, fileName, fileSize, mimeType)
                = await _fileStorageService.SaveFileAsync(dto.File, folderName);

            material.ContentUrl = contentUrl;
            material.FileName = fileName;
            material.FileSize = fileSize;
            material.MimeType = mimeType;
            material.FileHash = await ComputeFileHashAsync(dto.File);
        }

        material.UpdatedAt = DateTime.UtcNow;

        await _courseRepository.UpdateMaterialAsync(material);
        return material;
    }

    public async Task DeleteMaterialAsync(Guid materialId, Guid userId, UserRole role)
    {
        var material = await _courseRepository.GetMaterialForUpdateByIdAsync(materialId)
            ?? throw new NotFoundException("Material not found.");

        var lesson = await _courseRepository.GetLessonByIdAsync(material.LessonId)
            ?? throw new NotFoundException("Parent lesson not found.");

        var module = await _courseRepository.GetModuleByIdAsync(lesson.ModuleId)
            ?? throw new NotFoundException("Parent module not found.");

        var course = await _courseRepository.GetCourseByIdAsync(module.CourseId)
            ?? throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        material.MaterialStatus = MaterialStatus.Deleted;
        material.DeletedAt = DateTime.UtcNow;
        material.UpdatedAt = DateTime.UtcNow;
        await _courseRepository.UpdateMaterialAsync(material);
    }

    private async Task RequireValidCategoryAsync(string category)
    {
        if (string.IsNullOrWhiteSpace(category))
            return;

        var exists = await _context.Categories
            .AsNoTracking()
            .AnyAsync(c => c.Name == category && c.IsActive);

        if (!exists)
            throw new ValidationException("Category is not recognized.");
    }

    private static async Task<string> ComputeFileHashAsync(IFormFile file)
    {
        using var sha = System.Security.Cryptography.SHA256.Create();
        await using var stream = file.OpenReadStream();
        var hash = await sha.ComputeHashAsync(stream);
        return Convert.ToHexString(hash);
    }

    public async Task ReorderMaterialsAsync(Guid lessonId, ReorderDto dto, Guid userId, UserRole role)
    {
        var lesson = await _courseRepository.GetLessonByIdAsync(lessonId);
        if (lesson == null)
            throw new NotFoundException("Parent lesson not found.");

        var module = await _courseRepository.GetModuleByIdAsync(lesson.ModuleId);
        if (module == null)
            throw new NotFoundException("Parent module not found.");

        var course = await _courseRepository.GetCourseByIdAsync(module.CourseId);
        if (course == null)
            throw new NotFoundException("Parent course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);

        var materials = (await _courseRepository
            .GetMaterialsForUpdateAsync(lessonId))
            .ToList();

        for (int i = 0; i < dto.OrderedIds.Count; i++)
        {
            var material = materials.First(m => m.MaterialId == dto.OrderedIds[i]);
            material.OrderIndex = i;
            material.UpdatedAt = DateTime.UtcNow;
        }

        await _courseRepository.SaveChangesAsync();
    }

    private async Task RequireCourseOwnershipByIdAsync(Guid courseId, Guid userId, UserRole role)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId);
        if (course == null)
            throw new NotFoundException("Course not found.");

        await EnsureCourseOwnershipAsync(course, userId, role);
    }

    private async Task EnsureInstructorCanCreateCoursesAsync(Guid instructorId)
    {
        var instructor = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == instructorId);

        if (instructor == null || instructor.Role != UserRole.Instructor)
            throw new UnauthorizedAccessException("Only instructors can perform this action.");

        if (!instructor.IsEmailVerified)
            throw new InvalidOperationException("Verify your email before creating courses.");

        if (instructor.InstitutionProfileId == null || instructor.Verified != InstitutionStatus.Verified)
            throw new InvalidOperationException(
                "You must be affiliated with a verified institution before creating courses.");
    }

    private async Task EnsureCourseOwnershipAsync(Course course, Guid userId, UserRole role)
    {
        if (role == UserRole.Admin)
            return;

        if (course.OwnerUserId.HasValue && course.OwnerUserId.Value == userId)
            return;

        if (role == UserRole.Instructor)
        {
            var assigned = await _context.CourseInstructors
                .AsNoTracking()
                .AnyAsync(ci => ci.CourseId == course.CourseId && ci.InstructorId == userId);

            if (assigned)
                return;
        }

        if (role == UserRole.Institution)
        {
            var profile = await _context.InstitutionProfiles
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.UserId == userId);

            if (profile != null && course.InstitutionId == profile.ProfileId)
                return;
        }

        throw new UnauthorizedAccessException("You do not own this course.");
    }

    public async Task<IEnumerable<Course>> GetCoursesByInstructorIdAsync(Guid instructorId, Guid userId, UserRole role)
    {
        if (role == UserRole.Instructor && instructorId != userId)
            throw new UnauthorizedAccessException("Instructors can only view their own courses.");

        var courses = await (from ci in _context.CourseInstructors.AsNoTracking()
                             join c in _context.Courses.AsNoTracking() on ci.CourseId equals c.CourseId
                             where ci.InstructorId == instructorId && c.CourseStatus != CourseStatus.Deleted
                             select c)
            .ToListAsync();

        return courses;
    }
}
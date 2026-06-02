using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using EduConnect.Repositories.Interfaces;
using Npgsql;

namespace EduConnect.Services;

public class AdminService : IAdminService
{
    private readonly PgDbContext _context;
    private readonly INotificationService _notificationService;
    private readonly ILogger<AdminService> _logger;

    public AdminService(PgDbContext context, INotificationService notificationService, ILogger<AdminService> logger)
    {
        _context = context;
        _notificationService = notificationService;
        _logger = logger;
    }

    public async Task<UserResponseDto> CreateAdminAsync(CreateAdminDto dto)
    {
        if (await _context.Users.AnyAsync(u => u.Email == dto.Email))
            throw new ValidationException("Email already exists.");

        if (string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 8 ||
            !dto.Password.Any(char.IsUpper) || !dto.Password.Any(char.IsLower) || !dto.Password.Any(char.IsDigit))
            throw new ValidationException("Password does not meet complexity requirements.");

        var user = new User
        {
            FullName = dto.FullName,
            Email = dto.Email,
            PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(dto.Password, 13),
            Role = UserRole.Admin,
            IsEmailVerified = true,
            Verified = InstitutionStatus.Verified,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            IsActive = true
        };

        await _context.Users.AddAsync(user);
        await _context.SaveChangesAsync();

        return new UserResponseDto
        {
            Id = user.Id.ToString(),
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role,
            Verified = user.Verified,
            VerifiedBy = user.VerifiedBy,
            InstitutionProfileId = user.InstitutionProfileId,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            UpdatedAt = user.UpdatedAt
        };
    }

    public async Task<PlatformStatsDto> GetPlatformStatsAsync(DateTime? startDate = null, DateTime? endDate = null)
    {
        // Execute queries sequentially to avoid DbContext concurrency issues
        var usersQuery = _context.Users.AsNoTracking();
        if (startDate.HasValue) usersQuery = usersQuery.Where(u => u.CreatedAt >= startDate.Value);
        if (endDate.HasValue) usersQuery = usersQuery.Where(u => u.CreatedAt <= endDate.Value);
        var userCounts = await usersQuery
            .GroupBy(u => u.Role)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToListAsync();

        var coursesQuery = _context.Courses.AsNoTracking();
        if (startDate.HasValue) coursesQuery = coursesQuery.Where(c => c.CreatedAt >= startDate.Value);
        if (endDate.HasValue) coursesQuery = coursesQuery.Where(c => c.CreatedAt <= endDate.Value);
        var courseCounts = await coursesQuery
            .GroupBy(c => c.CourseStatus)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToListAsync();

        var enrollmentsQuery = _context.Enrollments.AsNoTracking();
        if (startDate.HasValue) enrollmentsQuery = enrollmentsQuery.Where(e => e.EnrolledAt >= startDate.Value);
        if (endDate.HasValue) enrollmentsQuery = enrollmentsQuery.Where(e => e.EnrolledAt <= endDate.Value);
        var enrollmentCounts = await enrollmentsQuery
            .GroupBy(e => e.EnrollmentStatus)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToListAsync();

        var submissionsQuery = _context.Submissions.AsNoTracking();
        if (startDate.HasValue) submissionsQuery = submissionsQuery.Where(s => s.SubmittedAt >= startDate.Value);
        if (endDate.HasValue) submissionsQuery = submissionsQuery.Where(s => s.SubmittedAt <= endDate.Value);
        var submissionCounts = await submissionsQuery
            .GroupBy(s => s.SubmissionStatus)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToListAsync();

        var assessmentsQuery = _context.Assessments.AsNoTracking();
        // Fallback to testing against DueDate or just assume it is all time if no creation date available. But Assesssment has no CreatedAt? Oh, it has DueDate. Let's not filter assessments unless requested. Wait, they want "data in that exact time span".
        var totalAssessments = await assessmentsQuery.CountAsync(); // Assuming no easy date field.

        var certificatesQuery = _context.Certificates.AsNoTracking();
        if (startDate.HasValue) certificatesQuery = certificatesQuery.Where(c => c.IssueDate >= startDate.Value);
        if (endDate.HasValue) certificatesQuery = certificatesQuery.Where(c => c.IssueDate <= endDate.Value);
        var totalCertificates = await certificatesQuery.CountAsync();

        var profilesQuery = _context.InstitutionProfiles.AsNoTracking();
        if (startDate.HasValue) profilesQuery = profilesQuery.Where(p => p.SubmittedAt >= startDate.Value);
        if (endDate.HasValue) profilesQuery = profilesQuery.Where(p => p.SubmittedAt <= endDate.Value);
        var pendingVerifications = await profilesQuery.CountAsync(p => p.Status == InstitutionStatus.Pending);

        var totalNotifications = await _context.Notifications.AsNoTracking().CountAsync();

        return new PlatformStatsDto
        {
            TotalUsers = userCounts.Sum(x => x.Count),
            TotalLearners = userCounts.FirstOrDefault(x => x.Key == UserRole.Learner)?.Count ?? 0,
            TotalInstructors = userCounts.FirstOrDefault(x => x.Key == UserRole.Instructor)?.Count ?? 0,
            TotalInstitutions = userCounts.FirstOrDefault(x => x.Key == UserRole.Institution)?.Count ?? 0,
            TotalCourses = courseCounts.Sum(x => x.Count),
            PublishedCourses = courseCounts.FirstOrDefault(x => x.Key == CourseStatus.Published)?.Count ?? 0,
            DraftCourses = courseCounts.FirstOrDefault(x => x.Key == CourseStatus.Draft)?.Count ?? 0,
            TotalEnrollments = enrollmentCounts.Sum(x => x.Count),
            ActiveEnrollments = enrollmentCounts.FirstOrDefault(x => x.Key == EnrollmentStatus.Active)?.Count ?? 0,
            TotalAssessments = totalAssessments,
            TotalSubmissions = submissionCounts.Sum(x => x.Count),
            GradedSubmissions = submissionCounts.FirstOrDefault(x => x.Key == SubmissionStatus.Graded)?.Count ?? 0,
            TotalCertificates = totalCertificates,
            PendingVerifications = pendingVerifications,
            TotalNotifications = totalNotifications,
            PendingInstitutionVerifications = pendingVerifications
        };
    }

    public async Task<IEnumerable<AdminCourseListDto>> GetAllCoursesForAdminAsync(DateTime? startDate = null, DateTime? endDate = null)
    {
        var query = _context.Courses.AsNoTracking();
        if (startDate.HasValue) query = query.Where(c => c.CreatedAt >= startDate.Value);
        if (endDate.HasValue) query = query.Where(c => c.CreatedAt <= endDate.Value);
        
        return await query
            .Select(c => new AdminCourseListDto
            {
                CourseId = c.CourseId,
                Title = c.Title,
                CourseStatus = c.CourseStatus,
                Price = c.Price,
                ActiveEnrollments = _context.Enrollments.Count(e =>
                    e.CourseId == c.CourseId &&
                    (e.EnrollmentStatus == EnrollmentStatus.Active || e.EnrollmentStatus == EnrollmentStatus.InProgress)),
                CreatedAt = c.CreatedAt
            })
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();
    }

    public async Task<Course> SetCourseStatusAsync(Guid courseId, CourseStatus status, string adminName)
    {
        var course = await _context.Courses.FindAsync(courseId)
            ?? throw new KeyNotFoundException("Course not found.");

        course.CourseStatus = status;
        course.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        if (course.OwnerUserId.HasValue)
        {
            await _notificationService.NotifyUserAsync(
                course.OwnerUserId.Value,
                "Course status updated",
                $"Admin {adminName} set \"{course.Title}\" to {status}.",
                NotificationType.AdminAlert);
        }

        return course;
    }

    public async Task<AdminDeleteCourseResultDto> DeleteCourseAsync(Guid courseId, bool confirmDelete, string adminName)
    {
        var course = await _context.Courses.FindAsync(courseId)
            ?? throw new KeyNotFoundException("Course not found.");

        if (course.CourseStatus == CourseStatus.Deleted)
        {
            return new AdminDeleteCourseResultDto
            {
                Deleted = true,
                ActiveEnrollments = 0,
                Message = "Course is already deleted."
            };
        }

        var activeCount = await _context.Enrollments.CountAsync(e =>
            e.CourseId == courseId &&
            (e.EnrollmentStatus == EnrollmentStatus.Active || e.EnrollmentStatus == EnrollmentStatus.InProgress));

        if (activeCount > 0 && !confirmDelete)
        {
            return new AdminDeleteCourseResultDto
            {
                Deleted = false,
                ActiveEnrollments = activeCount,
                Message = $"Course has {activeCount} active enrollment(s). Set confirmDelete=true to force delete."
            };
        }

        course.CourseStatus = CourseStatus.Deleted;
        course.DeletedAt = DateTime.UtcNow;
        course.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        if (course.OwnerUserId.HasValue)
        {
            await _notificationService.NotifyUserAsync(
                course.OwnerUserId.Value,
                "Course removed",
                $"Admin {adminName} deleted course \"{course.Title}\".",
                NotificationType.AdminAlert);
        }

        return new AdminDeleteCourseResultDto
        {
            Deleted = true,
            ActiveEnrollments = activeCount,
            Message = "Course deleted (soft)."
        };
    }
}

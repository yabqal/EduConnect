using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface ICourseService
{
    // Course
    Task<Course> CreateCourseAsync(CreateCourseDto course, Guid userId, UserRole role);
    Task<Course?> GetCourseByIdAsync(Guid courseId);
    Task<IEnumerable<Course>> GetAllCoursesAsync();
    Task<PagedResult<Course>> SearchCoursesAsync(CourseSearchParams searchParams);
    Task<IEnumerable<Course>> GetFeaturedCoursesAsync(int count = 6);
    Task<Course> PublishCourseAsync(Guid courseId, Guid userId, UserRole role);
    Task<Course> UnpublishCourseAsync(Guid courseId, Guid userId, UserRole role);
    Task<Course> UpdateCourseThumbnailAsync(Guid courseId, UpdateCourseThumbnailDto dto, Guid userId, UserRole role);

    // Module
    Task<Module> CreateModuleAsync(CreateModuleDto createModuleDto, Guid userId, UserRole role);
    Task<IEnumerable<Module>> GetModulesByCourseIdAsync(Guid courseId);

    // Lesson
    Task<Lesson> CreateLessonAsync(CreateLessonDto createLessonDto, Guid userId, UserRole role);
    Task<IEnumerable<Lesson>> GetLessonsByModuleIdAsync(Guid moduleId);

    // Material
    Task<Material> CreateMaterialAsync(CreateMaterialDto dto, Guid userId, UserRole role);
    Task<IEnumerable<Material>> GetMaterialsByLessonIdAsync(Guid lessonId, Guid? learnerId = null, UserRole? role = null);
    Task DeleteMaterialAsync(Guid materialId, Guid userId, UserRole role);

    // ================= UPDATE =================

    Task<Course> UpdateCourseAsync(Guid courseId, UpdateCourseDto dto, Guid userId, UserRole role);
    Task<Module> UpdateModuleAsync(Guid moduleId, UpdateModuleDto dto, Guid userId, UserRole role);
    Task<Lesson> UpdateLessonAsync(Guid lessonId, UpdateLessonDto dto, Guid userId, UserRole role);
    Task<Material> UpdateMaterialAsync(Guid materialId, UpdateMaterialDto dto, Guid userId, UserRole role);

    // ================= REORDER =================

    Task ReorderModulesAsync(Guid courseId, ReorderDto dto, Guid userId, UserRole role);
    Task ReorderLessonsAsync(Guid moduleId, ReorderDto dto, Guid userId, UserRole role);
    Task ReorderMaterialsAsync(Guid lessonId, ReorderDto dto, Guid userId, UserRole role);

    // Course instructors
    Task<IEnumerable<Course>> GetCoursesByInstructorIdAsync(Guid instructorId, Guid userId, UserRole role);
    Task<CourseInstructorDto> AddInstructorToCourseAsync(Guid courseId, AddCourseInstructorDto dto, Guid userId, UserRole role);
    Task<IEnumerable<CourseInstructorDto>> GetCourseInstructorsAsync(Guid courseId, Guid userId, UserRole role);
    Task RemoveCourseInstructorAsync(Guid courseId, Guid instructorId, Guid userId, UserRole role);
}
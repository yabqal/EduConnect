using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface ICourseRepository
{
    Task SaveChangesAsync();
    // Course
    Task AddCourseAsync(Course course);
    Task<Course?> GetCourseByIdAsync(Guid courseId);
    Task<IEnumerable<Course>> GetAllCoursesAsync();
    Task UpdateCourseAsync(Course course);

    // Module
    Task AddModuleAsync(Module module);
    Task<Module?> GetModuleByIdAsync(Guid moudleId);
    Task<IEnumerable<Module>> GetModulesByCourseIdAsync(Guid courseId);
    Task UpdateModuleAsync(Module module);
    Task<IEnumerable<Module>> GetModulesForUpdateAsync(Guid courseId);

    // Lesson
    Task AddLessonAsync(Lesson lesson);
    Task<Lesson?> GetLessonByIdAsync(Guid lessonId);
    Task<IEnumerable<Lesson>> GetLessonsByModuleIdAsync(Guid moduleId);
    Task UpdateLessonAsync(Lesson lesson);
    Task<IEnumerable<Lesson>> GetLessonsForUpdateAsync(Guid moduleId);

    // Material
    Task AddMaterialAsync(Material material);
    Task<Material?> GetMaterialByIdAsync(Guid materialId);
    Task<Material?> GetMaterialForUpdateByIdAsync(Guid materialId);
    Task<IEnumerable<Material>> GetMaterialsByLessonIdAsync(Guid lessonId);
    Task UpdateMaterialAsync(Material material);
    Task<IEnumerable<Material>> GetMaterialsForUpdateAsync(Guid lessonId);
}
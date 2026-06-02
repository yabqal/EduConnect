using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface IProgressRepository
{
    Task<IEnumerable<LessonProgress>> GetByLearnerAndCourseAsync(Guid learnerId, Guid courseId);
    Task<LessonProgress?> GetByLearnerAndLessonAsync(Guid learnerId, Guid lessonId);
    Task<LessonProgress> CreateAsync(LessonProgress progress);
    Task<LessonProgress> UpdateAsync(LessonProgress progress);
}

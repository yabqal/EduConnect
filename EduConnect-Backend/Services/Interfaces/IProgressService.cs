using EduConnect.Dtos;

namespace EduConnect.Services.Interfaces;

public interface IProgressService
{
    Task<CourseProgressResponseDto> GetCourseProgressAsync(Guid learnerId, Guid courseId);
    Task MarkLessonCompleteAsync(Guid learnerId, MarkLessonCompleteDto dto);
}

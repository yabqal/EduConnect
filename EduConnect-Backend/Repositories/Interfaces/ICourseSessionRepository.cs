using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface ICourseSessionRepository
{
  Task AddSessionAsync(CourseSession courseSession);
  Task UpdateSessionAsync(CourseSession courseSession);
  Task<CourseSession?> GetSessionByIdAsync(Guid sessionId);
  Task<CourseSession?> GetSessionForUpdateAsync(Guid sessionId);
  Task<IEnumerable<CourseSession>> GetSessionsByCourseIdAsync(Guid courseId);
}
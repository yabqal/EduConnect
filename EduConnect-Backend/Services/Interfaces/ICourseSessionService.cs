using EduConnect.Dtos;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface ICourseSessionService
{
    Task<SessionResponseDto> ScheduleSessionAsync(CreateSessionDto createSessionDto);
    Task<IEnumerable<SessionResponseDto>> GetSessionsByCourseIdAsync(Guid courseId);
    Task CancelSessionAsync(Guid sessionId);
    Task CompleteSessionAsync(Guid sessionId);
    Task UpdateSessionAsync(Guid sessionId, UpdateSessionDto updateSessionDto);
}
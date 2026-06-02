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

public class CourseSessionService : ICourseSessionService
{
    private readonly ICourseSessionRepository _courseSessionRepository;
    private readonly INotificationService _notificationService;
    private readonly PgDbContext _context;

    public CourseSessionService(
        ICourseSessionRepository courseSessionRepository,
        INotificationService notificationService,
        PgDbContext context)
    {
        _courseSessionRepository = courseSessionRepository;
        _notificationService = notificationService;
        _context = context;
    }

    public async Task<SessionResponseDto> ScheduleSessionAsync(CreateSessionDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Title))
            throw new ValidationException("Title can't be empty.");

        if (dto.StartTime <= DateTime.UtcNow)
            throw new ValidationException("Specified start time should be in the future.");

        if (dto.StartTime >= dto.EndTime)
            throw new ValidationException("End time can't be before start time.");

        var course = await _context.Courses.AsNoTracking().FirstOrDefaultAsync(c => c.CourseId == dto.CourseId);
        var courseTitle = course?.Title ?? "your course";
        if (course == null)
            throw new ValidationException("Course not found.");

        // Ensure course supports live sessions
        if (course.Mode != Mode.InstructorLed)
            throw new ValidationException("Course does not support instructor-led/live sessions.");

        var newSession = new CourseSession
        {
            CourseId = dto.CourseId,
            Title = dto.Title,
            StartTime = dto.StartTime,
            EndTime = dto.EndTime,
            MeetingUrl = dto.MeetingUrl,
            CreatedAt = DateTime.UtcNow
        };

        await _courseSessionRepository.AddSessionAsync(newSession);

        var learnerIds = await _context.Enrollments
            .Where(e => e.CourseId == dto.CourseId && e.EnrollmentStatus == EnrollmentStatus.Active)
            .Select(e => e.LearnerId)
            .ToListAsync();

        if (learnerIds.Count > 0)
            await _notificationService.NotifySessionScheduledAsync(learnerIds, courseTitle, dto.StartTime);

        return new SessionResponseDto
        {
            SessionId = newSession.CourseSessionId,
            Title = newSession.Title,
            StartTime = newSession.StartTime,
            EndTime = newSession.EndTime,
            MeetingUrl = newSession.MeetingUrl,
        };
    }

    public async Task<IEnumerable<SessionResponseDto>> GetSessionsByCourseIdAsync(Guid courseId)
    {
        var now = DateTime.UtcNow;
        var staleSessions = await _context.CourseSessions
            .Where(cs => cs.CourseId == courseId
                         && cs.SessionStatus == SessionStatus.Scheduled
                         && cs.EndTime <= now)
            .ToListAsync();

        if (staleSessions.Count > 0)
        {
            foreach (var session in staleSessions)
            {
                session.SessionStatus = SessionStatus.Completed;
                session.UpdatedAt = DateTime.UtcNow;
            }
            await _context.SaveChangesAsync();
        }

        var sessions = await _courseSessionRepository.GetSessionsByCourseIdAsync(courseId);
        return sessions.Select(MapSession);
    }

    public async Task CancelSessionAsync(Guid sessionId)
    {
        var session = await _courseSessionRepository.GetSessionForUpdateAsync(sessionId)
            ?? throw new NotFoundException("Course session not found.");

        session.SessionStatus = SessionStatus.Cancelled;
        session.UpdatedAt = DateTime.UtcNow;
        await _courseSessionRepository.UpdateSessionAsync(session);
    }

    public async Task CompleteSessionAsync(Guid sessionId)
    {
        var session = await _courseSessionRepository.GetSessionForUpdateAsync(sessionId)
            ?? throw new NotFoundException("Course session not found.");

        session.SessionStatus = SessionStatus.Completed;
        session.UpdatedAt = DateTime.UtcNow;
        await _courseSessionRepository.UpdateSessionAsync(session);
    }

    public async Task UpdateSessionAsync(Guid sessionId, UpdateSessionDto updateSessionDto)
    {
        var session = await _courseSessionRepository.GetSessionForUpdateAsync(sessionId)
            ?? throw new NotFoundException("Course session not found.");

        if (string.IsNullOrWhiteSpace(updateSessionDto.Title))
            throw new ValidationException("Title can't be empty.");

        if (updateSessionDto.StartTime <= DateTime.UtcNow)
            throw new ValidationException("Specified start time should be in the future.");

        if (updateSessionDto.StartTime >= updateSessionDto.EndTime)
            throw new ValidationException("End time can't be before start time.");

        session.Title = updateSessionDto.Title;
        session.StartTime = updateSessionDto.StartTime;
        session.EndTime = updateSessionDto.EndTime;
        session.MeetingUrl = updateSessionDto.MeetingUrl;
        session.UpdatedAt = DateTime.UtcNow;

        await _courseSessionRepository.UpdateSessionAsync(session);
    }

    private static SessionResponseDto MapSession(CourseSession session) => new()
    {
        SessionId = session.CourseSessionId,
        Title = session.Title,
        StartTime = session.StartTime,
        EndTime = session.EndTime,
        MeetingUrl = session.MeetingUrl
    };
}

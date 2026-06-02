using EduConnect.Data;
using EduConnect.Exceptions;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class CourseSessionRepository : ICourseSessionRepository
{
    private readonly PgDbContext _context;

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
    }

    public CourseSessionRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task AddSessionAsync(CourseSession courseSession)
    {
        try
        {
            _context.Add(courseSession);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to add session to database.", ex);
        }
    }

    public async Task UpdateSessionAsync(CourseSession courseSession)
    {
        try
        {
            _context.Update(courseSession);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to update session.", ex);
        }
    }

    public async Task<CourseSession?> GetSessionByIdAsync(Guid sessionId)
    {
        try
        {
            return await _context.CourseSessions
                .AsNoTracking()
                .FirstOrDefaultAsync(cs => cs.CourseSessionId == sessionId);
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to fetch session by id.", ex);
        }
    }

    public async Task<CourseSession?> GetSessionForUpdateAsync(Guid sessionId)
    {
        try
        {
            return await _context.CourseSessions
                .FirstOrDefaultAsync(cs => cs.CourseSessionId == sessionId);
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to fetch session by id.", ex);
        }
    }

    public async Task<IEnumerable<CourseSession>> GetSessionsByCourseIdAsync(Guid courseId)
    {
        try
        {
            return await _context.CourseSessions
                .AsNoTracking()
                .Where(cs => cs.CourseId == courseId)
                .ToListAsync();
        }
        catch (DbUpdateException ex)
        {
            throw new RepositoryException("Failed to fetch sessions by course.", ex);
        }
    }
}
using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class EnrollmentRepository : IEnrollmentRepository
{
    private readonly PgDbContext _context;

    public EnrollmentRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task<Enrollment> AddAsync(Enrollment enrollment)
    {
        await _context.Enrollments.AddAsync(enrollment);
        await _context.SaveChangesAsync();
        return enrollment;
    }

    public async Task<IEnumerable<Enrollment>> GetAllAsync()
    {
        return await _context.Enrollments
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<Enrollment?> GetByIdAsync(Guid enrollmentId)
    {
        return await _context.Enrollments
            .FirstOrDefaultAsync(e => e.EnrollmentId == enrollmentId);
    }

    public async Task<IEnumerable<Enrollment>> GetByLearnerIdAsync(Guid learnerId)
    {
        return await _context.Enrollments
            .Where(e => e.LearnerId == learnerId)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<IEnumerable<Enrollment>> GetByCourseIdAsync(Guid courseId)
    {
        return await _context.Enrollments
            .Where(e => e.CourseId == courseId)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<Enrollment?> GetByLearnerAndCourseAsync(Guid learnerId, Guid courseId)
    {
        return await _context.Enrollments
            .AsNoTracking()
            .FirstOrDefaultAsync(e =>
                e.LearnerId == learnerId &&
                e.CourseId == courseId);
    }

    public async Task UpdateAsync(Enrollment enrollment)
    {
        _context.Enrollments.Update(enrollment);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(Enrollment enrollment)
    {
        _context.Enrollments.Remove(enrollment);
        await _context.SaveChangesAsync();
    }
}
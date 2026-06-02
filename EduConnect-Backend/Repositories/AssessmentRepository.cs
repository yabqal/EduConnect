using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class AssessmentRepository : IAssessmentRepository
{
    private readonly PgDbContext _context;

    public AssessmentRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Assessment>> GetAllAsync()
    {
        return await _context.Assessments.ToListAsync();
    }

    public async Task<IEnumerable<Assessment>> GetByCourseIdAsync(Guid courseId)
    {
        return await _context.Assessments.Where(a => a.CourseId == courseId).ToListAsync();
    }

    public async Task<Assessment?> GetByIdAsync(Guid id)
    {
        return await _context.Assessments.FindAsync(id);
    }

    public async Task<Assessment> CreateAsync(Assessment assessment)
    {
        _context.Assessments.Add(assessment);
        await _context.SaveChangesAsync();
        return assessment;
    }

    public async Task<Assessment> UpdateAsync(Assessment assessment)
    {
        _context.Assessments.Update(assessment);
        await _context.SaveChangesAsync();
        return assessment;
    }

    public async Task DeleteAsync(Guid id)
    {
        var assessment = await GetByIdAsync(id);
        if (assessment != null)
        {
            _context.Assessments.Remove(assessment);
            await _context.SaveChangesAsync();
        }
    }
}

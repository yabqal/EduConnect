using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class ProgressRepository : IProgressRepository
{
    private readonly PgDbContext _context;

    public ProgressRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<LessonProgress>> GetByLearnerAndCourseAsync(Guid learnerId, Guid courseId)
    {
        return await _context.LessonProgresses
            .Where(p => p.LearnerId == learnerId && p.CourseId == courseId)
            .ToListAsync();
    }

    public async Task<LessonProgress?> GetByLearnerAndLessonAsync(Guid learnerId, Guid lessonId)
    {
        return await _context.LessonProgresses
            .FirstOrDefaultAsync(p => p.LearnerId == learnerId && p.LessonId == lessonId);
    }

    public async Task<LessonProgress> CreateAsync(LessonProgress progress)
    {
        _context.LessonProgresses.Add(progress);
        await _context.SaveChangesAsync();
        return progress;
    }

    public async Task<LessonProgress> UpdateAsync(LessonProgress progress)
    {
        _context.LessonProgresses.Update(progress);
        await _context.SaveChangesAsync();
        return progress;
    }
}

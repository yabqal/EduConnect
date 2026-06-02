using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class SubmissionRepository : ISubmissionRepository
{
    private readonly PgDbContext _context;

    public SubmissionRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Submission>> GetByAssessmentIdAsync(Guid assessmentId)
    {
        return await _context.Submissions.Where(s => s.AssessmentId == assessmentId).ToListAsync();
    }

    public async Task<IEnumerable<Submission>> GetByLearnerIdAsync(Guid learnerId)
    {
        return await _context.Submissions.Where(s => s.LearnerId == learnerId).ToListAsync();
    }

    public async Task<Submission?> GetByIdAsync(Guid id)
    {
        return await _context.Submissions.FindAsync(id);
    }

    public async Task<Submission> CreateAsync(Submission submission)
    {
        _context.Submissions.Add(submission);
        await _context.SaveChangesAsync();
        return submission;
    }

    public async Task<Submission> UpdateAsync(Submission submission)
    {
        _context.Submissions.Update(submission);
        await _context.SaveChangesAsync();
        return submission;
    }
}

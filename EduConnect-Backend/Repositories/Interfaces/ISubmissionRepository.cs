using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface ISubmissionRepository
{
    Task<IEnumerable<Submission>> GetByAssessmentIdAsync(Guid assessmentId);
    Task<IEnumerable<Submission>> GetByLearnerIdAsync(Guid learnerId);
    Task<Submission?> GetByIdAsync(Guid id);
    Task<Submission> CreateAsync(Submission submission);
    Task<Submission> UpdateAsync(Submission submission);
}

using EduConnect.Dtos;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface ISubmissionService
{
    Task<IEnumerable<Submission>> GetSubmissionsByAssessmentAsync(Guid assessmentId);
    Task<IEnumerable<Submission>> GetSubmissionsByLearnerAsync(Guid learnerId);
    Task<Submission?> GetSubmissionByIdAsync(Guid id);
    Task<StartAssessmentResponseDto> StartAssessmentAsync(Guid learnerId, Guid assessmentId);
    Task<Submission> SubmitAssessmentAsync(Guid learnerId, SubmitAssessmentDto dto);
    Task<Submission> SubmitAssignmentAsync(Guid learnerId, SubmitAssignmentDto dto);
    Task<Submission> CreateSubmissionAsync(Guid learnerId, CreateSubmissionDto dto);
    Task<Submission> GradeSubmissionAsync(Guid id, GradeSubmissionDto dto);
}

using EduConnect.Dtos;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface IAssessmentService
{
    Task<IEnumerable<Assessment>> GetAllAssessmentsAsync();
    Task<IEnumerable<Assessment>> GetAssessmentsByCourseAsync(Guid courseId);
    Task<Assessment?> GetAssessmentByIdAsync(Guid id);
    Task<IEnumerable<AssessmentQuestion>> GetQuestionsAsync(Guid assessmentId);
    Task<Assessment> CreateAssessmentAsync(CreateAssessmentDto dto);
    Task<Assessment> UpdateAssessmentAsync(Guid id, UpdateAssessmentDto dto);
    Task DeleteAssessmentAsync(Guid id);
}

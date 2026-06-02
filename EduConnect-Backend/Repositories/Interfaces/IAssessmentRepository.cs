using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface IAssessmentRepository
{
    Task<IEnumerable<Assessment>> GetAllAsync();
    Task<IEnumerable<Assessment>> GetByCourseIdAsync(Guid courseId);
    Task<Assessment?> GetByIdAsync(Guid id);
    Task<Assessment> CreateAsync(Assessment assessment);
    Task<Assessment> UpdateAsync(Assessment assessment);
    Task DeleteAsync(Guid id);
}

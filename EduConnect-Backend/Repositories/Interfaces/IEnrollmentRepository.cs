using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface IEnrollmentRepository
{
    Task<Enrollment> AddAsync(Enrollment enrollment);
    Task<Enrollment?> GetByIdAsync(Guid enrollmentId);
    Task<IEnumerable<Enrollment>> GetAllAsync();
    Task<IEnumerable<Enrollment>> GetByLearnerIdAsync(Guid learnerId);
    Task<IEnumerable<Enrollment>> GetByCourseIdAsync(Guid courseId);
    Task<Enrollment?> GetByLearnerAndCourseAsync(Guid learnerId, Guid courseId);
    Task UpdateAsync(Enrollment enrollment);
    Task DeleteAsync(Enrollment enrollment);
}
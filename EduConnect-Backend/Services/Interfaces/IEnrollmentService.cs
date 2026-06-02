using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface IEnrollmentService
{
    Task<EnrollResultDto> EnrollAsync(Guid learnerId, Guid courseId);
    Task EnsureLearnerEnrolledAsync(Guid learnerId, Guid courseId);
    Task<IEnumerable<EnrollmentResponseDto>> GetAllAsync(DateTime? startDate = null, DateTime? endDate = null);
    Task<IEnumerable<EnrollmentResponseDto>> GetByLearnerAsync(Guid learnerId);
    Task<IEnumerable<EnrollmentResponseDto>> GetByCourseAsync(Guid courseId);
    Task UpdateStatusAsync(Guid enrollmentId, EnrollmentStatus status);
    Task UnenrollAsync(Guid learnerId, Guid courseId);
}
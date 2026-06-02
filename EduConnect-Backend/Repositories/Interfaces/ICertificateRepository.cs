using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface ICertificateRepository
{
    Task<IEnumerable<Certificate>> GetByLearnerIdAsync(Guid learnerId);
    Task<Certificate?> GetByIdAsync(Guid id);
    Task<Certificate?> GetByVerificationCodeAsync(string code);
    Task<Certificate> CreateAsync(Certificate certificate);
}

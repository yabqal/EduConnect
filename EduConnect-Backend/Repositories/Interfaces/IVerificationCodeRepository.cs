using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface IVerificationCodeRepository
{
    Task CreateAsync(VerificationCode code);
    Task<VerificationCode?> GetValidCodeAsync(Guid userId, string code);
    Task InvalidateUnusedCodesAsync(Guid userId);
    Task UpdateAsync(VerificationCode code);
}

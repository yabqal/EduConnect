using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface IPasswordResetTokenRepository
{
    Task CreateAsync(PasswordResetToken token);
    Task<PasswordResetToken?> GetValidTokenAsync(Guid userId, string tokenHash);
    Task InvalidateUnusedTokensAsync(Guid userId);
    Task UpdateAsync(PasswordResetToken token);
}

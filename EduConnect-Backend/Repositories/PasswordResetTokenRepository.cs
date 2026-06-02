using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class PasswordResetTokenRepository : IPasswordResetTokenRepository
{
    private readonly PgDbContext _context;

    public PasswordResetTokenRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task CreateAsync(PasswordResetToken token)
    {
        _context.PasswordResetTokens.Add(token);
        await _context.SaveChangesAsync();
    }

    public async Task<PasswordResetToken?> GetValidTokenAsync(Guid userId, string tokenHash)
    {
        var now = DateTime.UtcNow;
        return await _context.PasswordResetTokens
            .Where(t => t.UserId == userId && t.TokenHash == tokenHash)
            .Where(t => t.UsedAt == null && t.ExpiresAt > now)
            .OrderByDescending(t => t.CreatedAt)
            .FirstOrDefaultAsync();
    }

    public async Task InvalidateUnusedTokensAsync(Guid userId)
    {
        var tokens = await _context.PasswordResetTokens
            .Where(t => t.UserId == userId && t.UsedAt == null)
            .ToListAsync();

        foreach (var token in tokens)
            token.UsedAt = DateTime.UtcNow;

        if (tokens.Count > 0)
            await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(PasswordResetToken token)
    {
        _context.PasswordResetTokens.Update(token);
        await _context.SaveChangesAsync();
    }
}

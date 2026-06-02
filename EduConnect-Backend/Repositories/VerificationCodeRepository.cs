using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class VerificationCodeRepository : IVerificationCodeRepository
{
    private readonly PgDbContext _context;

    public VerificationCodeRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task CreateAsync(VerificationCode code)
    {
        _context.VerificationCodes.Add(code);
        await _context.SaveChangesAsync();
    }

    public async Task<VerificationCode?> GetValidCodeAsync(Guid userId, string code)
    {
        var now = DateTime.UtcNow;
        return await _context.VerificationCodes
            .AsNoTracking()
            .Where(v => v.UserId == userId && v.Code == code)
            .Where(v => v.UsedAt == null && v.ExpiresAt > now)
            .OrderByDescending(v => v.CreatedAt)
            .FirstOrDefaultAsync();
    }

    public async Task InvalidateUnusedCodesAsync(Guid userId)
    {
        var codes = await _context.VerificationCodes
            .Where(v => v.UserId == userId && v.UsedAt == null)
            .ToListAsync();

        if (codes.Count == 0) return;

        foreach (var code in codes)
        {
            code.UsedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(VerificationCode code)
    {
        _context.VerificationCodes.Update(code);
        await _context.SaveChangesAsync();
    }
}

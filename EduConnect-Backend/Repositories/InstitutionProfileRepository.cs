using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class InstitutionProfileRepository : IInstitutionProfileRepository
{
    private readonly PgDbContext _context;

    public InstitutionProfileRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<InstitutionProfile>> GetAllAsync()
    {
        return await _context.InstitutionProfiles.ToListAsync();
    }

    public async Task<InstitutionProfile?> GetByUserIdAsync(Guid userId)
    {
        return await _context.InstitutionProfiles.FirstOrDefaultAsync(p => p.UserId == userId);
    }

    public async Task<InstitutionProfile?> GetByIdAsync(Guid id)
    {
        return await _context.InstitutionProfiles.FindAsync(id);
    }

    public async Task<InstitutionProfile> CreateAsync(InstitutionProfile profile)
    {
        _context.InstitutionProfiles.Add(profile);
        await _context.SaveChangesAsync();
        return profile;
    }

    public async Task<InstitutionProfile> UpdateAsync(InstitutionProfile profile)
    {
        _context.InstitutionProfiles.Update(profile);
        await _context.SaveChangesAsync();
        return profile;
    }
}

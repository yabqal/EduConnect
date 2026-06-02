using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class CertificateRepository : ICertificateRepository
{
    private readonly PgDbContext _context;

    public CertificateRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Certificate>> GetByLearnerIdAsync(Guid learnerId)
    {
        return await _context.Certificates.Where(c => c.LearnerId == learnerId).ToListAsync();
    }

    public async Task<Certificate?> GetByIdAsync(Guid id)
    {
        return await _context.Certificates.FindAsync(id);
    }

    public async Task<Certificate?> GetByVerificationCodeAsync(string code)
    {
        return await _context.Certificates.FirstOrDefaultAsync(c => c.VerificationCode == code);
    }

    public async Task<Certificate> CreateAsync(Certificate certificate)
    {
        _context.Certificates.Add(certificate);
        await _context.SaveChangesAsync();
        return certificate;
    }
}

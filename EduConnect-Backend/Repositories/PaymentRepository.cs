using EduConnect.Data;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Repositories;

public class PaymentRepository : IPaymentRepository
{
    private readonly PgDbContext _context;

    public PaymentRepository(PgDbContext context)
    {
        _context = context;
    }

    public async Task<Payment> CreateAsync(Payment payment)
    {
        _context.Payments.Add(payment);
        await _context.SaveChangesAsync();
        return payment;
    }

    public async Task<Payment?> GetByIdAsync(Guid id)
        => await _context.Payments.FirstOrDefaultAsync(p => p.PaymentId == id);

    public async Task<Payment?> GetByTransactionReferenceAsync(string transactionReference)
        => await _context.Payments.FirstOrDefaultAsync(p => p.TransactionReference == transactionReference);

    public async Task UpdateAsync(Payment payment)
    {
        _context.Payments.Update(payment);
        await _context.SaveChangesAsync();
    }
}

using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface IPaymentRepository
{
    Task<Payment> CreateAsync(Payment payment);
    Task<Payment?> GetByIdAsync(Guid id);
    Task<Payment?> GetByTransactionReferenceAsync(string transactionReference);
    Task UpdateAsync(Payment payment);
}

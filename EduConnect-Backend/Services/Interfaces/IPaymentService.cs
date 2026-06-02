using EduConnect.Dtos;

namespace EduConnect.Services.Interfaces;

public interface IPaymentService
{
    Task<PaymentResponseDto> InitiatePaymentAsync(Guid learnerId, Guid courseId);
    Task<PaymentResponseDto> CompletePaymentAsync(Guid paymentId, Guid learnerId, CompletePaymentDto dto);
    Task<PaymentResponseDto?> GetPaymentAsync(Guid paymentId, Guid learnerId);
    Task<PaymentResponseDto> RefundPaymentAsync(Guid paymentId, Guid learnerId);
}

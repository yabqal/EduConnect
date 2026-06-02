using System.ComponentModel.DataAnnotations;
using EduConnect.Enums;

namespace EduConnect.Dtos;

public class InitiatePaymentDto
{
    [Required]
    public Guid CourseId { get; set; }
}

public class PaymentResponseDto
{
    public Guid PaymentId { get; set; }
    public Guid CourseId { get; set; }
    public double Amount { get; set; }
    public PaymentStatus Status { get; set; }
    public required string TransactionReference { get; set; }
    public Guid? EnrollmentId { get; set; }
}

public class CompletePaymentDto
{
    [Required]
    public PaymentCompletionOutcome Outcome { get; set; }
}

public enum PaymentCompletionOutcome
{
    Success,
    Failed,
    Timeout
}

public class EnrollResultDto
{
    public bool RequiresPayment { get; set; }
    public Guid? PaymentId { get; set; }
    public Guid? EnrollmentId { get; set; }
    public string Message { get; set; } = string.Empty;
}

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class Payment
{
    [Key]
    public Guid PaymentId { get; set; }

    [ForeignKey("User")]
    public Guid LearnerId { get; set; }

    [ForeignKey("Course")]
    public Guid CourseId { get; set; }

    public double Amount { get; set; }

    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;

    public required string TransactionReference { get; set; }

    public Guid? EnrollmentId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? CompletedAt { get; set; }
}

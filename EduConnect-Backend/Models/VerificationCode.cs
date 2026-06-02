using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EduConnect.Models;

public class VerificationCode
{
    [Key]
    public Guid VerificationCodeId { get; set; }

    [ForeignKey("User")]
    public Guid UserId { get; set; }

    public required string Code { get; set; }

    public DateTime ExpiresAt { get; set; }

    public DateTime? UsedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

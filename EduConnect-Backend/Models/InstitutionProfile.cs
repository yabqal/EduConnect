using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class InstitutionProfile
{
    [Key]
    public Guid ProfileId { get; set; }
    
    [ForeignKey("User")]
    public Guid UserId { get; set; }
    
    public required string OrganizationName { get; set; }
    public string Description { get; set; } = string.Empty;
    public string DocumentUrl { get; set; } = string.Empty;
    
    public InstitutionStatus Status { get; set; } = InstitutionStatus.Pending;
    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewedBy { get; set; }
}

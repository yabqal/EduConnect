using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EduConnect.Models;

public class Certificate
{
    [Key]
    public Guid CertificateId { get; set; }
    
    [ForeignKey("User")]
    public Guid LearnerId { get; set; }
    
    [ForeignKey("Course")]
    public Guid CourseId { get; set; }
    
    public DateTime IssueDate { get; set; } = DateTime.UtcNow;
    public string CertificateUrl { get; set; } = string.Empty;
    public string VerificationCode { get; set; } = string.Empty;
}

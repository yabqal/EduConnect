using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class Submission
{
    [Key]
    public Guid SubmissionId { get; set; }
    
    [ForeignKey("Assessment")]
    public Guid AssessmentId { get; set; }
    
    [ForeignKey("User")]
    public Guid LearnerId { get; set; }
    
    public string FileUrl { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;

    public string AnswersJson { get; set; } = "{}";

    public int AttemptNumber { get; set; } = 1;

    public DateTime? StartedAt { get; set; }
    
    public SubmissionStatus SubmissionStatus { get; set; } = SubmissionStatus.Submitted;
    public double? Score { get; set; }
    public string Feedback { get; set; } = string.Empty;
    
    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
    public DateTime? GradedAt { get; set; }
}

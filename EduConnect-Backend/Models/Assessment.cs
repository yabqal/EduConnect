using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class Assessment
{
    [Key]
    public Guid AssessmentId { get; set; }
    
    [ForeignKey("Course")]
    public Guid CourseId { get; set; }

    [ForeignKey("Lesson")]
    public Guid? LessonId { get; set; }   // optional — links assessment to a specific lesson

    public required string Title { get; set; }
    public string Description { get; set; } = string.Empty;
    public AssessmentType AssessmentType { get; set; } = AssessmentType.Quiz;
    public AssessmentStatus AssessmentStatus { get; set; } = AssessmentStatus.Draft;
    public bool AutoGrade { get; set; } = false;  // true = system grades automatically
    
    public double MaxScore { get; set; } = 100.0;
    public double PassingScore { get; set; } = 50.0;

    public int? TimeLimitMinutes { get; set; }

    public int MaxAttempts { get; set; } = 3;
    
    public bool IsScheduled { get; set; } = false;
    // General-purpose deadline flag for assignments or other assessment types
    public bool HasDeadline { get; set; } = false;
    public DateTime? DueDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; }
}

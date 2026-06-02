using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EduConnect.Models;

public class LessonProgress
{
    [Key]
    public Guid ProgressId { get; set; }

    [ForeignKey("User")]
    public Guid LearnerId { get; set; }

    [ForeignKey("Lesson")]
    public Guid LessonId { get; set; }

    [ForeignKey("Course")]
    public Guid CourseId { get; set; }

    public bool IsCompleted { get; set; } = false;
    public DateTime? CompletedAt { get; set; }
    public DateTime LastAccessedAt { get; set; } = DateTime.UtcNow;
}

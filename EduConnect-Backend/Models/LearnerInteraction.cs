using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EduConnect.Models;

public class LearnerInteraction
{
    [Key]
    public Guid InteractionId { get; set; }

    [ForeignKey("User")]
    public Guid LearnerId { get; set; }

    public Guid? CourseId { get; set; }

    public string Category { get; set; } = string.Empty;

    public string InteractionType { get; set; } = "View";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

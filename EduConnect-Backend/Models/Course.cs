using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class Course
{
    [Key]
    public Guid CourseId { get; set; }
    public required string Title { get; set; }
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public Mode Mode { get; set; }
    public double Price { get; set; }
    public CourseStatus CourseStatus { get; set; } = CourseStatus.Draft;

    public string Level { get; set; } = string.Empty;

    public string? ThumbnailUrl { get; set; }

    [ForeignKey("Course")]
    public Guid? PrerequisiteCourseId { get; set; }

    [ForeignKey("InstitutionProfile")]
    public Guid? InstitutionId { get; set; }

    [ForeignKey("User")]
    public Guid? OwnerUserId { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }
}
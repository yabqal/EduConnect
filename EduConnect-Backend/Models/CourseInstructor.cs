using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EduConnect.Models;

public class CourseInstructor
{
    [ForeignKey("Course")]
    public Guid CourseId { get; set; }

    [ForeignKey("User")]
    public Guid InstructorId { get; set; }

    [StringLength(50)]
    public string Role { get; set; } = "Instructor";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

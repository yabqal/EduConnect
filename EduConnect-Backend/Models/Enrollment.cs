using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class Enrollment
{
    [Key]
    public Guid EnrollmentId { get; set; }
    [ForeignKey("User")]
    public Guid LearnerId { get; set; }
    [ForeignKey("Course")]
    public Guid CourseId { get; set; }
    public EnrollmentStatus EnrollmentStatus { get; set; } = EnrollmentStatus.Active;
    public DateTime EnrolledAt { get; set; }
}
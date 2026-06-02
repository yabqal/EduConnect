using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EduConnect.Models;

public class SessionAttendance
{
    [Key]
    public Guid SessionAttendanceId { get; set; }
    [ForeignKey("Course")]
    public Guid CourseSessionId { get; set; }
    [ForeignKey("User")]
    public Guid StudentId { get; set; }
    public bool Attended { get; set; }
}
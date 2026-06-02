using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class CourseSession
{
    [Key]
    public Guid CourseSessionId { get; set; }
    [ForeignKey("Course")]
    public Guid CourseId { get; set; }
    public required string Title { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string MeetingUrl { get; set; } = string.Empty;
    public SessionStatus SessionStatus{ get; set; } = SessionStatus.Scheduled;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
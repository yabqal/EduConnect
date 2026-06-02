using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class Lesson
{
  [Key]
  public Guid LessonId { get; set; }
  [ForeignKey("Module")]
  public required Guid ModuleId { get; set; }
  public required string Title { get; set; }
  public int OrderIndex { get; set; }
  public string Summary { get; set; } = string.Empty;
  public LessonStatus LessonStatus { get; set; } = LessonStatus.Draft;
  public DateTime CreatedAt { get; set; }
  public DateTime UpdatedAt { get; set; }
}
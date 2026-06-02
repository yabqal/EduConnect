using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class Module
{
  [Key]
  public Guid ModuleId { get; set; }
  [ForeignKey("Course")]
  public required Guid  CourseId { get; set; }
  public required string Title { get; set; }
  public string Description { get; set; } = string.Empty;
  public int OrderIndex { get; set; }
  public ModuleStatus ModuleStatus { get; set; } = ModuleStatus.Draft;
  public DateTime CreatedAt { get; set; }
  public DateTime UpdatedAt { get; set; }
}
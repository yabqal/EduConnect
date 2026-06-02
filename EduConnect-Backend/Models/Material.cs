using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class Material
{
    [Key]
    public Guid MaterialId { get; set; }
    [ForeignKey("Lesson")]
    public required Guid LessonId { get; set; }
    public MaterialType MaterialType { get; set; }
    public string Description { get; set; } = string.Empty;
    public string TextContent { get; set; } = string.Empty;
    public string ContentUrl { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public long FileSize { get; set; }
    public string MimeType { get; set; } = string.Empty;
    public string FileHash { get; set; } = string.Empty;
    public int OrderIndex { get; set; }
    public MaterialStatus MaterialStatus { get; set; } = MaterialStatus.Draft;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }
}
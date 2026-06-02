using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EduConnect.Models;

public class InstitutionDocument
{
    [Key]
    public Guid DocumentId { get; set; }

    [ForeignKey("InstitutionProfile")]
    public Guid ProfileId { get; set; }

    public string FileName { get; set; } = string.Empty;

    public string OriginalFileName { get; set; } = string.Empty;

    public string FileHash { get; set; } = string.Empty;

    public long FileSize { get; set; }

    public string MimeType { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;

    public bool IsDeleted { get; set; } = false;

    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;

    public DateTime? ReplacedAt { get; set; }

    public DateTime? DeletedAt { get; set; }
}

using System.ComponentModel.DataAnnotations;

namespace EduConnect.Models;

public class Category
{
    [Key]
    public Guid CategoryId { get; set; }

    [StringLength(100)]
    public required string Name { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

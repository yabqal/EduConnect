using System.ComponentModel.DataAnnotations;

namespace EduConnect.Dtos;

public class CreateCategoryDto
{
    [Required]
    public required string Name { get; set; }
}

public class UpdateCategoryDto
{
    [Required]
    public required string Name { get; set; }
    public bool? IsActive { get; set; }
}

public class CategoryResponseDto
{
    public Guid CategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; }
}

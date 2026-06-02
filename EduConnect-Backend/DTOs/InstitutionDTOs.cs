using System.ComponentModel.DataAnnotations;
using EduConnect.Enums;

namespace EduConnect.Dtos;

public class SubmitVerificationDto
{
    [Required]
    public required string OrganizationName { get; set; }
    public string Description { get; set; } = string.Empty;
    public string DocumentUrl { get; set; } = string.Empty;
}

/// <summary>Multipart form for institution verification document upload (Swagger-friendly).</summary>
public class SubmitVerificationUploadDto
{
    [Required]
    public required string OrganizationName { get; set; }
    public string Description { get; set; } = string.Empty;
    [Required]
    public required IFormFile Document { get; set; }
}

public class ReviewInstitutionDto
{
    [Required]
    public InstitutionStatus Status { get; set; }
}

public class ReviewInstructorDto
{
    [Required]
    public InstitutionStatus Status { get; set; }
}

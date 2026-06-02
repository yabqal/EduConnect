using System.ComponentModel.DataAnnotations;

namespace EduConnect.Dtos;

public class GenerateCertificateDto
{
    [Required]
    public Guid CourseId { get; set; }
    [Required]
    public Guid LearnerId { get; set; }
    public string CourseTitle { get; set; } = string.Empty;
}

public class CertificateVerificationDto
{
    public bool IsValid { get; set; }
    public string VerificationCode { get; set; } = string.Empty;
    public string LearnerName { get; set; } = string.Empty;
    public string CourseTitle { get; set; } = string.Empty;
    public string? InstitutionName { get; set; }
    public DateTime IssueDate { get; set; }
    public string VerifyUrl { get; set; } = string.Empty;
}

public class CertificateEligibilityDto
{
    public bool IsEligible { get; set; }
    public List<string> MissingRequirements { get; set; } = [];
    public Guid? ExistingCertificateId { get; set; }
}

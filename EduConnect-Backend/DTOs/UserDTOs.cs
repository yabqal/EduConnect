using System.ComponentModel.DataAnnotations;
using EduConnect.Enums;

namespace EduConnect.Dtos;

public class UserResponseDto
{
    public required string Id { get; set; }
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public UserRole Role { get; set; }
    public InstitutionStatus Verified { get; set; }
    public string ? VerifiedBy { get; set; }
    public Guid? InstitutionProfileId { get; set; }
    public bool IsActive{ get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class VerifyInstitutionDto
{
    public InstitutionStatus Verified { get; set; }
}

public class ChangeUserRoleDto
{
    [Required]
    public UserRole Role { get; set; }
}

public class AdminResetPasswordDto
{
    [Required]
    [MinLength(8)]
    public required string NewPassword { get; set; }
}

public class RequestInstitutionAffiliationDto
{
    [Required]
    public Guid InstitutionProfileId { get; set; }
}

public class CreateAdminDto
{
    [Required]
    [StringLength(200)]
    public required string FullName { get; set; }

    [Required]
    [EmailAddress]
    public required string Email { get; set; }

    [Required]
    [MinLength(8)]
    public required string Password { get; set; }
}
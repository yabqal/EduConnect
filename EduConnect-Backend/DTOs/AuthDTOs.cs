using System.Text.Json.Serialization;
using System.ComponentModel.DataAnnotations;

namespace EduConnect.Dtos;

public class LoginDto
{
    [Required]
    public required string Email { get; set; }
    [Required]
    public required string Password { get; set; }
}

public class SignUpDto
{
    [Required]
    public required string FullName { get; set; }
    [Required]
    [EmailAddress]
    public required string Email { get; set; }
    public string ? PhoneNumber { get; set; } = string.Empty;
    [Required]
    public required string Password { get; set; }
}

public class SignUpResponseDto
{
    public required string FullName { get; set; }
    public required string Email { get; set; }
}

public class AuthResponseDto
{
    public bool Success { get; set; }
    public string ? Message { get; set; }
    public string ? Token { get; set; }
    public string ? UserId { get; set; }
    public string ? FullName { get; set; }
    public string ? Email { get; set; }
}

public class RegisterInstitutionDto
{
    public required string InstitutionName { get; set; }
    public required string Email { get; set; }
    public required string PhoneNumber { get; set; }
    public required string Password { get; set; }
}

public class RegisterInstructorDto
{
    [Required]
    public required string FullName { get; set; }
    [Required]
    [EmailAddress]
    public required string Email { get; set; }
    public string? PhoneNumber { get; set; } = string.Empty;
    [Required]
    public required string Password { get; set; }
    /// <summary>Optional. Links instructor to an institution pending affiliation approval.</summary>
    public Guid? InstitutionProfileId { get; set; }
}

public class ForgotPasswordDto
{
    [Required]
    [EmailAddress]
    public required string Email { get; set; }
}

public class ResetPasswordDto
{
    [Required]
    [EmailAddress]
    public required string Email { get; set; }
    public string? Code { get; set; }
    [JsonPropertyName("token")]
    public string? Token { get; set; }
    [Required]
    public required string NewPassword { get; set; }
}

public class RequestVerificationDto
{
    [Required]
    [EmailAddress]
    public required string Email { get; set; }
}

public class ConfirmVerificationDto
{
    [Required]
    [EmailAddress]
    public required string Email { get; set; }
    [Required]
    public required string Code { get; set; }
}
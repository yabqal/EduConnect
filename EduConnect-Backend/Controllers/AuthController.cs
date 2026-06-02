using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Helpers;
using EduConnect.Services.Interfaces;
using EduConnect.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduConnect.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IAdminService _adminService;
    private readonly PgDbContext _context;

    public AuthController(IAuthService authService, IAdminService adminService, PgDbContext context)
    {
        _authService = authService;
        _adminService = adminService;
        _context = context;
    }

    [HttpPost("signup")]
    [AllowAnonymous]
    public async Task<IActionResult> SignUp([FromBody] SignUpDto signUpDto)
    {
        try
        {
            var created = await _authService.RegisterUser(signUpDto, UserRole.Learner);
            return Ok(ApiResponse<SignUpResponseDto>.SuccessResponse(created, "User signed up successfully!"));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponse<SignUpResponseDto>.ErrorResponse(ex.Message));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<SignUpResponseDto>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginDto loginDto)
    {
        try
        {
            var response = await _authService.Login(loginDto);
            return Ok(ApiResponse<AuthResponseDto>.SuccessResponse(response, "Login successful!"));
        }
        catch (Exception ex)
        {
            return Unauthorized(ApiResponse<AuthResponseDto>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("register/institution")]
    [AllowAnonymous]
    public async Task<IActionResult> RegisterInstitution([FromBody] RegisterInstitutionDto registerInstitutionDto)
    {
        try
        {
            var signUpDto = new SignUpDto
            {
                FullName = registerInstitutionDto.InstitutionName,
                Email = registerInstitutionDto.Email,
                PhoneNumber = registerInstitutionDto.PhoneNumber,
                Password = registerInstitutionDto.Password
            };
            var created = await _authService.RegisterUser(signUpDto, UserRole.Institution);
            return Ok(ApiResponse<SignUpResponseDto>.SuccessResponse(created, "Institution registered successfully!"));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponse<SignUpResponseDto>.ErrorResponse(ex.Message));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<SignUpResponseDto>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("register/instructor")]
    [AllowAnonymous]
    public async Task<IActionResult> RegisterInstructor([FromBody] RegisterInstructorDto registerInstructorDto)
    {
        try
        {
            var signUpDto = new SignUpDto
            {
                FullName = registerInstructorDto.FullName,
                Email = registerInstructorDto.Email,
                PhoneNumber = registerInstructorDto.PhoneNumber,
                Password = registerInstructorDto.Password
            };

            var created = await _authService.RegisterUser(
                signUpDto,
                UserRole.Instructor,
                registerInstructorDto.InstitutionProfileId);

            return Ok(ApiResponse<SignUpResponseDto>.SuccessResponse(created, "Instructor registered successfully!"));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponse<SignUpResponseDto>.ErrorResponse(ex.Message));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<SignUpResponseDto>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("bootstrap-admin")]
    [AllowAnonymous]
    public async Task<IActionResult> BootstrapAdmin([FromBody] CreateAdminDto dto)
    {
        try
        {
            var adminExists = await _context.Users.AnyAsync(u => u.Role == UserRole.Admin);
            if (adminExists)
                return Conflict(ApiResponse<UserResponseDto>.ErrorResponse("Admin already exists."));

            var admin = await _adminService.CreateAdminAsync(dto);
            return Ok(ApiResponse<UserResponseDto>.SuccessResponse(admin, "Admin created successfully."));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<UserResponseDto>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("verify/request")]
    [AllowAnonymous]
    public async Task<IActionResult> RequestVerification([FromBody] RequestVerificationDto dto)
    {
        try
        {
            await _authService.RequestEmailVerificationAsync(dto.Email);
            return Ok(ApiResponse<string>.SuccessResponse("Verification code sent.", "Email verification"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<string>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("verify/confirm")]
    [AllowAnonymous]
    public async Task<IActionResult> ConfirmVerification([FromBody] ConfirmVerificationDto dto)
    {
        try
        {
            await _authService.ConfirmEmailVerificationAsync(dto.Email, dto.Code);
            return Ok(ApiResponse<string>.SuccessResponse("Email verified successfully.", "Email verification"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<string>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("verify/resend")]
    [AllowAnonymous]
    public async Task<IActionResult> ResendVerification([FromBody] RequestVerificationDto dto)
    {
        try
        {
            await _authService.RequestEmailVerificationAsync(dto.Email);
            return Ok(ApiResponse<string>.SuccessResponse("Verification code resent.", "Email verification"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<string>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto)
    {
        try
        {
            await _authService.RequestPasswordResetAsync(dto.Email);
            return Ok(ApiResponse<string>.SuccessResponse(
                "If an account exists for this email, a reset token has been sent.",
                "Password reset"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<string>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto dto)
    {
        try
        {
            await _authService.ResetPasswordAsync(dto);
            return Ok(ApiResponse<string>.SuccessResponse("Password reset successfully.", "Password reset"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<string>.ErrorResponse(ex.Message));
        }
    }
}

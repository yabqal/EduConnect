using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using Microsoft.Extensions.Logging;

namespace EduConnect.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _userRepository;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IVerificationCodeRepository _verificationCodeRepository;
    private readonly IPasswordResetTokenRepository _passwordResetTokenRepository;
    private readonly IInstitutionProfileRepository _institutionProfileRepository;
    private readonly IEmailSender _emailSender;
    private readonly ILogger<AuthService> _logger;

    private const int MaxFailedLoginAttempts = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan VerificationCodeDuration = TimeSpan.FromMinutes(3);
    // Keep password reset codes short-lived (match verification code duration)
    private static readonly TimeSpan PasswordResetDuration = VerificationCodeDuration;

    public AuthService(
        IUserRepository userRepository,
        IJwtTokenService jwtTokenService,
        IVerificationCodeRepository verificationCodeRepository,
        IPasswordResetTokenRepository passwordResetTokenRepository,
        IInstitutionProfileRepository institutionProfileRepository,
        IEmailSender emailSender,
        ILogger<AuthService> logger)
    {
        _userRepository = userRepository;
        _jwtTokenService = jwtTokenService;
        _verificationCodeRepository = verificationCodeRepository;
        _passwordResetTokenRepository = passwordResetTokenRepository;
        _institutionProfileRepository = institutionProfileRepository;
        _emailSender = emailSender;
        _logger = logger;
    }

    public async Task<SignUpResponseDto> RegisterUser(SignUpDto signUpDto, UserRole userRole, Guid? institutionProfileId = null)
    {
        var email = NormalizeEmail(signUpDto.Email);

        if (await _userRepository.GetUserByEmailAsync(email) != null)
            throw new InvalidOperationException("Email taken.");

        ValidatePassword(signUpDto.Password);

        var newUser = new User
        {
            FullName = signUpDto.FullName,
            Email = email,
            PhoneNumber = signUpDto.PhoneNumber,
            PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(signUpDto.Password, 13),
            Role = userRole,
            IsEmailVerified = false,
            Verified = InstitutionStatus.Pending
        };

        if (userRole == UserRole.Instructor && institutionProfileId.HasValue)
        {
            var institution = await _institutionProfileRepository.GetByIdAsync(institutionProfileId.Value);
            if (institution == null)
                throw new InvalidOperationException("Institution not found.");

            if (institution.Status != InstitutionStatus.Verified)
                throw new InvalidOperationException("Institution must be verified before instructors can affiliate.");

            newUser.InstitutionProfileId = institution.ProfileId;
            newUser.Verified = InstitutionStatus.Pending;
        }

        await _userRepository.AddUserAsync(newUser);
        await CreateAndSendVerificationCodeAsync(newUser);

        return new SignUpResponseDto
        {
            FullName = newUser.FullName,
            Email = newUser.Email
        };
    }

    public async Task<AuthResponseDto> Login(LoginDto loginDto)
    {
        var email = NormalizeEmail(loginDto.Email);
        var user = await _userRepository.GetUserByEmailAsync(email);

        if (user == null || user.IsActive == false)
            throw new UnauthorizedAccessException("Credentials do not match.");

        var passwordValid = BCrypt.Net.BCrypt.EnhancedVerify(loginDto.Password, user.PasswordHash);

        // If the password is invalid and the account is currently locked, report lockout.
        if (!passwordValid)
        {
            if (user.LockoutUntil.HasValue && user.LockoutUntil.Value > DateTime.UtcNow)
                throw new UnauthorizedAccessException("Account is locked. Try again later.");

            user.FailedLoginCount += 1;
            if (user.FailedLoginCount >= MaxFailedLoginAttempts)
            {
                user.LockoutUntil = DateTime.UtcNow.Add(LockoutDuration);
                user.FailedLoginCount = 0;
            }

            user.UpdatedAt = DateTime.UtcNow;
            await _userRepository.UpdateUserAsync(user);
            throw new UnauthorizedAccessException("Credentials do not match.");
        }

        if (!user.IsEmailVerified)
            throw new InvalidOperationException("Email not verified.");

        user.FailedLoginCount = 0;
        user.LockoutUntil = null;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(user);

        var token = _jwtTokenService.GenerateToken(user);

        return new AuthResponseDto
        {
            Success = true,
            Token = token,
            UserId = user.Id.ToString(),
            FullName = user.FullName,
            Email = user.Email
        };
    }

    public async Task RequestEmailVerificationAsync(string email)
    {
        var user = await _userRepository.GetUserByEmailAsync(NormalizeEmail(email));
        if (user == null)
            throw new KeyNotFoundException("User not found.");

        if (user.IsEmailVerified)
            throw new InvalidOperationException("Email already verified.");

        await _verificationCodeRepository.InvalidateUnusedCodesAsync(user.Id);
        await CreateAndSendVerificationCodeAsync(user);
    }

    public async Task ConfirmEmailVerificationAsync(string email, string code)
    {
        var user = await _userRepository.GetUserByEmailAsync(NormalizeEmail(email));
        if (user == null)
            throw new KeyNotFoundException("User not found.");

        var verification = await _verificationCodeRepository.GetValidCodeAsync(user.Id, code);
        if (verification == null)
            throw new InvalidOperationException("Invalid or expired verification code.");

        verification.UsedAt = DateTime.UtcNow;
        await _verificationCodeRepository.UpdateAsync(verification);

        user.IsEmailVerified = true;
        user.EmailVerifiedAt = DateTime.UtcNow;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(user);
    }

    public async Task RequestPasswordResetAsync(string email)
    {
        var user = await _userRepository.GetUserByEmailAsync(NormalizeEmail(email));
        if (user == null)
            return;
        // Use a simple 6-digit numeric code for password reset (one-time)
        await _passwordResetTokenRepository.InvalidateUnusedTokensAsync(user.Id);

        var code = GenerateVerificationCode();
        var tokenHash = HashToken(code);

        await _passwordResetTokenRepository.CreateAsync(new PasswordResetToken
        {
            UserId = user.Id,
            TokenHash = tokenHash,
            ExpiresAt = DateTime.UtcNow.Add(VerificationCodeDuration)
        });

        var subject = "Reset your EduConnect password";
        var textBody = $"Your password reset code is {code}. This code expires in three minutes. After verifying the code, choose a new strong password that you will remember.";
        var htmlBody = $"<p>Your password reset code is <strong>{code}</strong>.</p>" +
                   "<p>This code expires in three minutes.</p>" +
                   "<p>After verifying the code, choose a new strong password that you will remember.</p>";

        await _emailSender.SendEmailAsync(user.Email, subject, textBody, htmlBody);
    }

    public async Task ResetPasswordAsync(ResetPasswordDto dto)
    {
        var user = await _userRepository.GetUserByEmailAsync(NormalizeEmail(dto.Email));
        if (user == null)
            throw new InvalidOperationException("Invalid or expired reset token.");

        ValidatePassword(dto.NewPassword);

        var resetCode = (dto.Code ?? dto.Token)?.Trim();
        if (string.IsNullOrWhiteSpace(resetCode))
            throw new InvalidOperationException("Invalid or expired reset token.");

        var tokenHash = HashToken(resetCode);
        _logger.LogInformation("Attempting password reset for {Email} with code hash {Hash}", user.Email, tokenHash);

        var resetToken = await _passwordResetTokenRepository.GetValidTokenAsync(user.Id, tokenHash);
        if (resetToken == null)
        {
            _logger.LogWarning("No valid reset token found for user {Email}", user.Email);
            throw new InvalidOperationException("Invalid or expired reset token.");
        }

        resetToken.UsedAt = DateTime.UtcNow;
        await _passwordResetTokenRepository.UpdateAsync(resetToken);

        user.PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(dto.NewPassword, 13);
        user.FailedLoginCount = 0;
        user.LockoutUntil = null;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(user);

        _logger.LogInformation("Password successfully reset for {Email}", user.Email);
    }

    private async Task CreateAndSendVerificationCodeAsync(User user)
    {
        var code = GenerateVerificationCode();
        var verification = new VerificationCode
        {
            UserId = user.Id,
            Code = code,
            ExpiresAt = DateTime.UtcNow.Add(VerificationCodeDuration)
        };

        await _verificationCodeRepository.CreateAsync(verification);

        var subject = "Verify your EduConnect email";
        var textBody = $"Your verification code is {code}. This code expires in three minutes.";
        var htmlBody = $"<p>Your verification code is <strong>{code}</strong>.</p>" +
                   "<p>This code expires in three minutes.</p>";

        try
        {
            _logger.LogInformation("Sending verification code to {Email}", user.Email);
            await _emailSender.SendEmailAsync(user.Email, subject, textBody, htmlBody);
            _logger.LogInformation("Verification code sent to {Email}", user.Email);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send verification email to {Email}", user.Email);
            throw;
        }
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    private static string GenerateVerificationCode()
    {
        var code = RandomNumberGenerator.GetInt32(0, 1000000);
        return code.ToString("D6");
    }

    private static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private static void ValidatePassword(string password)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length < 8)
            throw new ValidationException("Password must be at least 8 characters.");

        if (!password.Any(char.IsUpper))
            throw new ValidationException("Password must contain at least one uppercase letter.");

        if (!password.Any(char.IsLower))
            throw new ValidationException("Password must contain at least one lowercase letter.");

        if (!password.Any(char.IsDigit))
            throw new ValidationException("Password must contain at least one number.");
    }
}

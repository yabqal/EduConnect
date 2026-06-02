using EduConnect.Dtos;
using EduConnect.Enums;

namespace EduConnect.Services.Interfaces;

public interface IAuthService
{
    Task<SignUpResponseDto> RegisterUser(SignUpDto signUpDto, UserRole userRole, Guid? institutionProfileId = null);
    Task<AuthResponseDto> Login(LoginDto loginDto);
    Task RequestEmailVerificationAsync(string email);
    Task ConfirmEmailVerificationAsync(string email, string code);
    Task RequestPasswordResetAsync(string email);
    Task ResetPasswordAsync(ResetPasswordDto dto);
}

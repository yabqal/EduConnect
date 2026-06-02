using EduConnect.Dtos;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface IUserService
{
    public Task<List<User>> GetAllUsersAsync();
    public Task<UserResponseDto> GetUserByIdAsync(Guid id);
    public Task<UserResponseDto> VerifyInstitutionAsync(VerifyInstitutionDto verifyInstitutionDto, Guid id, string adminId);
    public Task<bool> DeactivateUserAsync(Guid id);
    public Task<bool> ActivateUserAsync(Guid id);
    Task<UserResponseDto> ChangeUserRoleAsync(Guid id, ChangeUserRoleDto dto);
    Task DeleteUserAsync(Guid id);
    Task AdminResetPasswordAsync(Guid id, AdminResetPasswordDto dto);
    Task<List<UserResponseDto>> GetInstructorsByInstitutionAsync(Guid institutionUserId);
    Task<UserResponseDto> RequestInstitutionAffiliationAsync(Guid instructorId, RequestInstitutionAffiliationDto dto);
    Task<UserResponseDto> LeaveInstitutionAffiliationAsync(Guid instructorId);
    Task<UserResponseDto> GetCurrentUserAsync(Guid userId);
}
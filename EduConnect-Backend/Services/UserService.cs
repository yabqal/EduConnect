using System.ComponentModel.DataAnnotations;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Exceptions;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;

namespace EduConnect.Services;

public class UserService : IUserService
{
    private readonly IUserRepository _userRepository;
    private readonly IInstitutionProfileRepository _institutionProfileRepository;

    public UserService(IUserRepository userRepository, IInstitutionProfileRepository institutionProfileRepository)
    {
        _userRepository = userRepository;
        _institutionProfileRepository = institutionProfileRepository;
    }

    public async Task<List<User>> GetAllUsersAsync()
        => await _userRepository.GetAllUsersAsync();

    public async Task<UserResponseDto> GetUserByIdAsync(Guid id)
    {
        var user = await _userRepository.GetUserByIdAsync(id);
        if (user == null)
            throw new NotFoundException($"User with id: {id} not found.");

        return MapUser(user);
    }

    public async Task<UserResponseDto> VerifyInstitutionAsync(VerifyInstitutionDto verifyInstitutionDto, Guid id, string adminId)
    {
        var institution = await _userRepository.GetUserByIdAsync(id);
        if (institution == null || institution.Role != UserRole.Institution)
            throw new NotFoundException($"Institution with ID: {id} not found!");

        institution.Verified = verifyInstitutionDto.Verified;
        institution.VerifiedBy = adminId;
        institution.UpdatedAt = DateTime.UtcNow;

        await _userRepository.UpdateUserAsync(institution);
        return MapUser(institution);
    }

    public async Task<bool> DeactivateUserAsync(Guid id)
    {
        var user = await _userRepository.GetUserByIdAsync(id);
        if (user == null)
            throw new NotFoundException($"User with ID: {id} not found!");

        if (!user.IsActive)
            return true;

        user.IsActive = false;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(user);
        return true;
    }

    public async Task<bool> ActivateUserAsync(Guid id)
    {
        var user = await _userRepository.GetUserByIdAsync(id);
        if (user == null)
            throw new NotFoundException($"User with ID: {id} not found!");

        if (user.IsActive)
            return true;

        user.IsActive = true;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(user);
        return true;
    }

    public async Task<UserResponseDto> ChangeUserRoleAsync(Guid id, ChangeUserRoleDto dto)
    {
        var user = await _userRepository.GetUserByIdAsync(id);
        if (user == null)
            throw new NotFoundException($"User with ID: {id} not found!");

        if (dto.Role == UserRole.Admin)
            throw new InvalidOperationException("Cannot assign Admin role through this endpoint.");

        user.Role = dto.Role;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(user);
        return MapUser(user);
    }

    public async Task DeleteUserAsync(Guid id)
    {
        var user = await _userRepository.GetUserByIdAsync(id);
        if (user == null)
            throw new NotFoundException($"User with ID: {id} not found!");

        if (user.Role == UserRole.Admin)
            throw new InvalidOperationException("Cannot delete admin accounts.");

        await _userRepository.DeleteUserAsync(id);
    }

    public async Task AdminResetPasswordAsync(Guid id, AdminResetPasswordDto dto)
    {
        ValidatePassword(dto.NewPassword);

        var user = await _userRepository.GetUserByIdAsync(id);
        if (user == null)
            throw new NotFoundException($"User with ID: {id} not found!");

        user.PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(dto.NewPassword, 13);
        user.FailedLoginCount = 0;
        user.LockoutUntil = null;
        user.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(user);
    }

    public async Task<List<UserResponseDto>> GetInstructorsByInstitutionAsync(Guid institutionUserId)
    {
        var profile = await _institutionProfileRepository.GetByUserIdAsync(institutionUserId);
        if (profile == null)
            throw new NotFoundException("Institution profile not found.");

        var instructors = await _userRepository.GetInstructorsByInstitutionProfileIdAsync(profile.ProfileId);
        return instructors.Select(MapUser).ToList();
    }

    public async Task<UserResponseDto> RequestInstitutionAffiliationAsync(Guid instructorId, RequestInstitutionAffiliationDto dto)
    {
        var instructor = await _userRepository.GetUserByIdAsync(instructorId);
        if (instructor == null || instructor.Role != UserRole.Instructor)
            throw new NotFoundException("Instructor not found.");

        var institution = await _institutionProfileRepository.GetByIdAsync(dto.InstitutionProfileId);
        if (institution == null)
            throw new NotFoundException("Institution not found.");

        if (institution.Status != InstitutionStatus.Verified)
            throw new InvalidOperationException("Institution must be verified before affiliation.");

        if (instructor.InstitutionProfileId.HasValue && instructor.InstitutionProfileId != dto.InstitutionProfileId)
            throw new InvalidOperationException("Leave your current institution before requesting a new affiliation.");

        instructor.InstitutionProfileId = dto.InstitutionProfileId;
        instructor.Verified = InstitutionStatus.Pending;
        instructor.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(instructor);

        return MapUser(instructor);
    }

    public async Task<UserResponseDto> LeaveInstitutionAffiliationAsync(Guid instructorId)
    {
        var instructor = await _userRepository.GetUserByIdAsync(instructorId);
        if (instructor == null || instructor.Role != UserRole.Instructor)
            throw new NotFoundException("Instructor not found.");

        if (!instructor.InstitutionProfileId.HasValue)
            throw new InvalidOperationException("You are not affiliated with an institution.");

        instructor.InstitutionProfileId = null;
        instructor.Verified = InstitutionStatus.Pending;
        instructor.VerifiedBy = null;
        instructor.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(instructor);

        return MapUser(instructor);
    }

    private static UserResponseDto MapUser(User user) => new()
    {
        Id = user.Id.ToString(),
        FullName = user.FullName,
        Email = user.Email,
        Role = user.Role,
        Verified = user.Verified,
        VerifiedBy = user.VerifiedBy,
        InstitutionProfileId = user.InstitutionProfileId,
        IsActive = user.IsActive,
        CreatedAt = user.CreatedAt,
        UpdatedAt = user.UpdatedAt
    };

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

    public async Task<UserResponseDto> GetCurrentUserAsync(Guid userId)
    {
        var user = await _userRepository.GetUserByIdAsync(userId);

        if (user == null)
            throw new Exception("User not found.");

        return new UserResponseDto
        {
            Id = user.Id.ToString(),
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role,
            Verified = user.Verified,
            InstitutionProfileId = user.InstitutionProfileId,
            IsActive = user.IsActive
        };
    }
}

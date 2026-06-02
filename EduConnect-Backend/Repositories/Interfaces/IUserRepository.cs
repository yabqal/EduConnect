using EduConnect.Enums;
using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface IUserRepository
{
  Task AddUserAsync(User user);
  Task<User?> GetUserByEmailAsync(string email);
  Task<User?> GetUserByPhoneAsync(string phone);
  Task<List<User>> GetAllUsersAsync();
  Task<User?> GetUserByIdAsync(Guid id);
  Task UpdateUserAsync(User user);
  Task DeleteUserAsync(Guid id);
  Task<List<User>> GetInstructorsByInstitutionProfileIdAsync(Guid institutionProfileId);
  Task<List<User>> GetUsersByRoleAsync(UserRole role);
}
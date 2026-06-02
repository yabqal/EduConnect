using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface IJwtTokenService
{
  string GenerateToken(User user);
}
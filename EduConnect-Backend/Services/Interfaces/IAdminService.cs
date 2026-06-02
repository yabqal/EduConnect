using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface IAdminService
{
    Task<PlatformStatsDto> GetPlatformStatsAsync(DateTime? startDate = null, DateTime? endDate = null);
    Task<IEnumerable<AdminCourseListDto>> GetAllCoursesForAdminAsync(DateTime? startDate = null, DateTime? endDate = null);
    Task<Course> SetCourseStatusAsync(Guid courseId, CourseStatus status, string adminName);
    Task<AdminDeleteCourseResultDto> DeleteCourseAsync(Guid courseId, bool confirmDelete, string adminName);
    Task<UserResponseDto> CreateAdminAsync(CreateAdminDto dto);
}

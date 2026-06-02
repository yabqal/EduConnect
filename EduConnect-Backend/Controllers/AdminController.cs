using EduConnect.Dtos;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly IAdminService _adminService;

    public AdminController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetPlatformStats([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
    {
        return Ok(await _adminService.GetPlatformStatsAsync(startDate, endDate));
    }

    [HttpGet("courses")]
    public async Task<IActionResult> GetAllCourses([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
    {
        return Ok(await _adminService.GetAllCoursesForAdminAsync(startDate, endDate));
    }

    [HttpPost("users")]
    public async Task<IActionResult> CreateAdmin([FromBody] CreateAdminDto dto)
    {
        try
        {
            var admin = await _adminService.CreateAdminAsync(dto);
            return CreatedAtAction(nameof(GetPlatformStats), new { }, admin);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPut("courses/{courseId}/status")]
    public async Task<IActionResult> SetCourseStatus(Guid courseId, [FromBody] AdminCourseActionDto dto)
    {
        if (!dto.CourseStatus.HasValue)
            return BadRequest("courseStatus is required.");

        var adminName = User.FindFirstValue(ClaimTypes.Email) ?? "Admin";
        var course = await _adminService.SetCourseStatusAsync(courseId, dto.CourseStatus.Value, adminName);
        return Ok(course);
    }

    [HttpDelete("courses/{courseId}")]
    public async Task<IActionResult> DeleteCourse(Guid courseId, [FromQuery] bool confirmDelete = false)
    {
        var adminName = User.FindFirstValue(ClaimTypes.Email) ?? "Admin";
        var result = await _adminService.DeleteCourseAsync(courseId, confirmDelete, adminName);
        return result.Deleted ? Ok(result) : Conflict(result);
    }
}

using System.Security.Claims;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EnrollmentController : ControllerBase
{
    private readonly IEnrollmentService _service;

    public EnrollmentController(IEnrollmentService service)
    {
        _service = service;
    }

    private Guid GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null)
            throw new UnauthorizedAccessException("There is no ID token!");
        return Guid.Parse(userIdClaim.Value);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> EnrollByAdmin([FromBody] EnrollByAdminDto enrollByAdminDto)
    {
        var enrollment = await _service.EnrollAsync(enrollByAdminDto.LearnerId, enrollByAdminDto.CourseId);
        return Ok(enrollment);
    }

    [HttpPost("enroll")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> Enroll([FromBody] EnrollDto enrollDto)
    {
        var learnerId = GetCurrentUserId();
        var result = await _service.EnrollAsync(learnerId, enrollDto.CourseId);
        return Ok(result);
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
    {
        return Ok(await _service.GetAllAsync(startDate, endDate));
    }

    [HttpGet("learner/{learnerId}")]
    [Authorize(Roles = "Admin,Instructor,Institution")]
    public async Task<IActionResult> GetByLearner(Guid learnerId)
    {
        return Ok(await _service.GetByLearnerAsync(learnerId));
    }

    [HttpGet("course/{courseId}")]
    [Authorize(Roles = "Admin,Instructor,Institution")]
    public async Task<IActionResult> GetByCourse(Guid courseId)
    {
        return Ok(await _service.GetByCourseAsync(courseId));
    }

    [HttpPut("{enrollmentId}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateStatus(Guid enrollmentId, EnrollmentStatus status)
    {
        await _service.UpdateStatusAsync(enrollmentId, status);
        return Ok("Status updated successfully.");
    }

    [HttpDelete]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UnenrollByAdmin([FromBody] UnenrollByAdminDto unenrollByAdminDto)
    {
        await _service.UnenrollAsync(unenrollByAdminDto.LearnerId, unenrollByAdminDto.CourseId);
        return Ok("Enrollment cancelled successfully.");
    }

    [HttpGet("my")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> GetMyEnrollments()
    {
        var learnerId = GetCurrentUserId();
        return Ok(await _service.GetByLearnerAsync(learnerId));
    }

    [HttpDelete("unenroll")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> Unenroll([FromBody] UnenrollDto unenrollDto)
    {
        var learnerId = GetCurrentUserId();
        await _service.UnenrollAsync(learnerId, unenrollDto.CourseId);
        return Ok("Enrollment cancelled successfully.");
    }
}

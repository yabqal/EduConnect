using EduConnect.Dtos;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Instructor,Institution")]
public class CourseSessionController : ControllerBase
{
    private readonly ICourseSessionService _courseSessionService;

    public CourseSessionController(ICourseSessionService courseSessionService)
    {
        _courseSessionService = courseSessionService;
    }

    [HttpPost]
    public async Task<IActionResult> ScheduleSession(CreateSessionDto createSessionDto)
    {
        var session = await _courseSessionService.ScheduleSessionAsync(createSessionDto);
        return Ok(session);
    }

    [HttpGet("{courseId}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetCourseSessions([FromRoute] Guid courseId)
    {
        var sessions = await _courseSessionService.GetSessionsByCourseIdAsync(courseId);
        return Ok(sessions);
    }

    [HttpDelete("cancel/{sessionId}")]
    public async Task<IActionResult> CancelSession([FromRoute] Guid sessionId)
    {
        await _courseSessionService.CancelSessionAsync(sessionId);
        return Ok("Session cancelled successfully.");
    }

    [HttpPut("complete/{sessionId}")]
    public async Task<IActionResult> CompleteSession([FromRoute] Guid sessionId)
    {
        await _courseSessionService.CompleteSessionAsync(sessionId);
        return Ok("Session completed successfully.");
    }

    [HttpPut("update/{sessionId}")]
    public async Task<IActionResult> UpdateSession(Guid sessionId, UpdateSessionDto updateSessionDto)
    {
        await _courseSessionService.UpdateSessionAsync(sessionId, updateSessionDto);
        return Ok("Session updated successfully.");
    }
}

using EduConnect.Dtos;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Learner")]
public class ProgressController : ControllerBase
{
    private readonly IProgressService _progressService;

    public ProgressController(IProgressService progressService)
    {
        _progressService = progressService;
    }

    // GET /api/progress/{courseId} — get learner's progress in a course
    [HttpGet("{courseId}")]
    public async Task<IActionResult> GetCourseProgress(Guid courseId)
    {
        var learnerId = GetLearnerId();
        if (learnerId == null) return Unauthorized();

        var progress = await _progressService.GetCourseProgressAsync(learnerId.Value, courseId);
        return Ok(progress);
    }

    // POST /api/progress/complete — mark a lesson as completed
    [HttpPost("complete")]
    public async Task<IActionResult> MarkComplete([FromBody] MarkLessonCompleteDto dto)
    {
        var learnerId = GetLearnerId();
        if (learnerId == null) return Unauthorized();

        await _progressService.MarkLessonCompleteAsync(learnerId.Value, dto);
        return Ok(new { message = "Lesson marked as complete." });
    }

    private Guid? GetLearnerId()
    {
        var str = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(str, out var id) ? id : null;
    }
}

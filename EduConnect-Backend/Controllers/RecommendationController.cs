using EduConnect.Dtos;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class RecommendationController : ControllerBase
{
    private readonly IRecommendationService _recommendationService;

    public RecommendationController(IRecommendationService recommendationService)
    {
        _recommendationService = recommendationService;
    }

    // GET /api/recommendation — personalized recommendations for logged-in learner
    [HttpGet]
    public async Task<IActionResult> GetRecommendations([FromQuery] int topN = 5)
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdStr, out Guid learnerId))
            return Unauthorized();

        var results = await _recommendationService.GetRecommendationsAsync(learnerId, topN);
        return Ok(results);
    }

    // GET /api/recommendation/{learnerId} — admin or instructor view for a specific learner
    [HttpGet("{learnerId}")]
    [Authorize(Roles = "Admin,Instructor")]
    public async Task<IActionResult> GetRecommendationsForLearner(Guid learnerId, [FromQuery] int topN = 5)
    {
        var results = await _recommendationService.GetRecommendationsAsync(learnerId, topN);
        return Ok(results);
    }

    [HttpPost("track")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> TrackInteraction([FromBody] TrackInteractionDto dto)
    {
        var learnerId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await _recommendationService.TrackInteractionAsync(learnerId, dto.CourseId, dto.Category, dto.InteractionType);
        return Ok(new { message = "Interaction recorded." });
    }
}

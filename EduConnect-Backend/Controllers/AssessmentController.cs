using EduConnect.Dtos;
using EduConnect.Models;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AssessmentController : ControllerBase
{
    private readonly IAssessmentService _assessmentService;

    public AssessmentController(IAssessmentService assessmentService)
    {
        _assessmentService = assessmentService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAllAssessments()
    {
        var assessments = await _assessmentService.GetAllAssessmentsAsync();
        return Ok(assessments);
    }

    [HttpGet("course/{courseId}")]
    public async Task<IActionResult> GetAssessmentsByCourse(Guid courseId)
    {
        var assessments = await _assessmentService.GetAssessmentsByCourseAsync(courseId);
        return Ok(assessments);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetAssessmentById(Guid id)
    {
        var assessment = await _assessmentService.GetAssessmentByIdAsync(id);
        if (assessment == null) return NotFound("Assessment not found");
        return Ok(assessment);
    }

    [HttpGet("{id}/questions")]
    [Authorize(Roles = "Learner,Instructor,Admin")]
    public async Task<IActionResult> GetQuestions(Guid id)
    {
        return Ok(await _assessmentService.GetQuestionsAsync(id));
    }

    [HttpPost]
    [Authorize(Roles = "Instructor,Admin")]
    public async Task<IActionResult> CreateAssessment([FromBody] CreateAssessmentDto dto)
    {
        var created = await _assessmentService.CreateAssessmentAsync(dto);
        return CreatedAtAction(nameof(GetAssessmentById), new { id = created.AssessmentId }, created);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Instructor,Admin")]
    public async Task<IActionResult> UpdateAssessment(Guid id, [FromBody] UpdateAssessmentDto dto)
    {
        try
        {
            var updated = await _assessmentService.UpdateAssessmentAsync(id, dto);
            return Ok(updated);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Instructor,Admin")]
    public async Task<IActionResult> DeleteAssessment(Guid id)
    {
        await _assessmentService.DeleteAssessmentAsync(id);
        return NoContent();
    }
}

using EduConnect.Dtos;
using EduConnect.Models;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SubmissionController : ControllerBase
{
    private readonly ISubmissionService _submissionService;
    private readonly IFileStorageService _fileStorageService;

    public SubmissionController(ISubmissionService submissionService, IFileStorageService fileStorageService)
    {
        _submissionService = submissionService;
        _fileStorageService = fileStorageService;
    }

    [HttpGet("assessment/{assessmentId}")]
    [Authorize(Roles = "Instructor,Admin")]
    public async Task<IActionResult> GetSubmissionsByAssessment(Guid assessmentId)
    {
        var submissions = await _submissionService.GetSubmissionsByAssessmentAsync(assessmentId);
        return Ok(submissions);
    }

    [HttpGet("learner")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> GetSubmissionsByLearner()
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdString, out Guid learnerId))
            return Unauthorized("Invalid user ID");

        var submissions = await _submissionService.GetSubmissionsByLearnerAsync(learnerId);
        return Ok(submissions);
    }

    [HttpGet("{id}")]
    [Authorize]
    public async Task<IActionResult> GetSubmissionById(Guid id)
    {
        var submission = await _submissionService.GetSubmissionByIdAsync(id);
        if (submission == null) return NotFound("Submission not found");
        return Ok(submission);
    }

    [HttpPost("start/{assessmentId}")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> StartAssessment(Guid assessmentId)
    {
        var learnerId = GetLearnerId();
        try
        {
            return Ok(await _submissionService.StartAssessmentAsync(learnerId, assessmentId));
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost("submit")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> SubmitAssessment([FromBody] SubmitAssessmentDto dto)
    {
        try
        {
            var result = await _submissionService.SubmitAssessmentAsync(GetLearnerId(), dto);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost("assignment/submit")]
    [Authorize(Roles = "Learner")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> SubmitAssignment([FromForm] SubmitAssignmentDto dto)
    {
        try
        {
            var result = await _submissionService.SubmitAssignmentAsync(GetLearnerId(), dto);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> CreateSubmission([FromForm] CreateSubmissionDto dto)
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdString, out Guid learnerId))
            return Unauthorized("Invalid user ID");

        try
        {
            if (dto.File != null)
            {
                var (contentUrl, _, _, _) = await _fileStorageService.SaveFileAsync(dto.File, "assignments");
                dto.FileUrl = contentUrl;
            }

            var created = await _submissionService.CreateSubmissionAsync(learnerId, dto);
            return CreatedAtAction(nameof(GetSubmissionById), new { id = created.SubmissionId }, created);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }

    [HttpPut("{id}/grade")]
    [Authorize(Roles = "Instructor,Admin")]
    public async Task<IActionResult> GradeSubmission(Guid id, [FromBody] GradeSubmissionDto dto)
    {
        try
        {
            var graded = await _submissionService.GradeSubmissionAsync(id, dto);
            return Ok(graded);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }

    private Guid GetLearnerId()
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.Parse(userIdString!);
    }
}

using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Helpers;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;
using System.Security.Claims;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class InstitutionController : ControllerBase
{
    private readonly IInstitutionProfileService _institutionProfileService;
    private readonly IUserService _userService;
    private readonly IWebHostEnvironment _environment;

    public InstitutionController(
        IInstitutionProfileService institutionProfileService,
        IUserService userService,
        IWebHostEnvironment environment)
    {
        _institutionProfileService = institutionProfileService;
        _userService = userService;
        _environment = environment;
    }

    private Guid GetCurrentUserId()
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdStr, out var userId))
            throw new UnauthorizedAccessException("Invalid user ID.");
        return userId;
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAllProfiles()
    {
        var profiles = await _institutionProfileService.GetAllProfilesAsync();
        return Ok(profiles);
    }

    [HttpGet("my")]
    [Authorize(Roles = "Institution")]
    public async Task<IActionResult> GetMyProfile()
    {
        var profile = await _institutionProfileService.GetProfileByUserIdAsync(GetCurrentUserId());
        if (profile == null)
            return NotFound("No profile found.");
        return Ok(profile);
    }

    [HttpGet("{profileId:guid}/document/{fileName}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetVerificationDocument(
        [FromRoute] Guid profileId,
        [FromRoute] string fileName,
        [FromQuery] bool download = false)
    {
        var profile = await _institutionProfileService.GetProfileByIdAsync(profileId);
        if (profile == null)
            return NotFound("Institution profile not found.");

        if (User.Identity?.IsAuthenticated == true && User.IsInRole("Institution"))
        {
            var currentUserId = GetCurrentUserId();
            if (profile.UserId != currentUserId)
                return Forbid();
        }

        var isActive = await _institutionProfileService.IsActiveDocumentAsync(profileId, fileName);
        if (!isActive)
            return NotFound("Verification document not found.");

        var filePath = Path.Combine(_environment.ContentRootPath, "Storage", "institution-documents", fileName);
        if (!System.IO.File.Exists(filePath))
            return NotFound("Verification document not found.");

        var provider = new FileExtensionContentTypeProvider();
        if (!provider.TryGetContentType(filePath, out var contentType))
            contentType = "application/octet-stream";

        if (download)
        {
            var downloadName = Path.GetFileName(fileName);
            return PhysicalFile(filePath, contentType, downloadName, enableRangeProcessing: true);
        }

        return PhysicalFile(filePath, contentType, enableRangeProcessing: true);
    }

    [HttpPost("verify")]
    [Authorize(Roles = "Institution")]
    public async Task<IActionResult> SubmitVerification([FromBody] SubmitVerificationDto dto)
    {
        try
        {
            var profile = await _institutionProfileService.SubmitVerificationAsync(GetCurrentUserId(), dto);
            return CreatedAtAction(nameof(GetMyProfile), profile);
        }
        catch (Exception ex)
        {
            return Conflict(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("verify/upload")]
    [Authorize(Roles = "Institution")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> SubmitVerificationWithUpload([FromForm] SubmitVerificationUploadDto form)
    {
        try
        {
            var dto = new SubmitVerificationDto
            {
                OrganizationName = form.OrganizationName,
                Description = form.Description
            };
            var profile = await _institutionProfileService.SubmitVerificationWithDocumentAsync(
                GetCurrentUserId(), dto, form.Document);
            return CreatedAtAction(nameof(GetMyProfile), profile);
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }

    [HttpPut("{id}/review")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ReviewInstitution(Guid id, [FromBody] ReviewInstitutionDto dto)
    {
        var reviewerName = User.FindFirstValue(ClaimTypes.Name)
                          ?? User.FindFirstValue(ClaimTypes.Email)
                          ?? "Admin";
        try
        {
            var updated = await _institutionProfileService.ReviewInstitutionAsync(id, reviewerName, dto);
            return Ok(updated);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }

    [HttpGet("instructors")]
    [Authorize(Roles = "Institution")]
    public async Task<IActionResult> GetMyInstructors()
    {
        try
        {
            var instructors = await _userService.GetInstructorsByInstitutionAsync(GetCurrentUserId());
            return Ok(instructors);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }

    [HttpGet("stats")]
    [Authorize(Roles = "Institution")]
    public async Task<IActionResult> GetMyStats()
    {
        try
        {
            var stats = await _institutionProfileService.GetInstitutionStatsAsync(GetCurrentUserId());
            return Ok(stats);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }

    [HttpPut("instructors/{instructorId}/review")]
    [Authorize(Roles = "Institution")]
    public async Task<IActionResult> ReviewInstructor(Guid instructorId, [FromBody] ReviewInstructorDto dto)
    {
        try
        {
            var updated = await _institutionProfileService.ReviewInstructorAsync(
                GetCurrentUserId(), instructorId, dto);
            return Ok(updated);
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }
}

using System.Security.Claims;
using EduConnect.Data;
using EduConnect.Enums;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/files")]
public class FileAccessController : ControllerBase
{
    private readonly PgDbContext _context;
    private readonly IFileAccessService _fileAccessService;
    private readonly IWebHostEnvironment _environment;

    public FileAccessController(
        PgDbContext context,
        IFileAccessService fileAccessService,
        IWebHostEnvironment environment)
    {
        _context = context;
        _fileAccessService = fileAccessService;
        _environment = environment;
    }

    [HttpPost("materials/{materialId:guid}/access")]
    [Authorize]
    public async Task<IActionResult> CreateMaterialAccessToken(Guid materialId)
    {
        var material = await _context.Materials
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.MaterialId == materialId && m.MaterialStatus != MaterialStatus.Deleted);

        if (material == null)
            return NotFound("Material not found.");

        var lesson = await _context.Lessons.AsNoTracking().FirstOrDefaultAsync(l => l.LessonId == material.LessonId);
        if (lesson == null)
            return NotFound("Lesson not found.");

        var module = await _context.Modules.AsNoTracking().FirstOrDefaultAsync(m => m.ModuleId == lesson.ModuleId);
        if (module == null)
            return NotFound("Module not found.");

        var course = await _context.Courses.AsNoTracking().FirstOrDefaultAsync(c => c.CourseId == module.CourseId);
        if (course == null)
            return NotFound("Course not found.");

        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();

        if (!await CanAccessCourseAsync(course, userId, role))
            return Forbid();

        var folder = material.MaterialType switch
        {
            MaterialType.Video => "videos",
            MaterialType.Image => "images",
            MaterialType.File => "documents",
            // MaterialType.Quiz => "documents",
            _ => "others"
        };

        var filePath = Path.Combine(_environment.ContentRootPath, "Storage", folder, material.ContentUrl);
        if (!System.IO.File.Exists(filePath))
            return NotFound("File not found.");

        var token = _fileAccessService.CreateToken(filePath);
        var baseUrl = HttpContext.Request.Scheme + "://" + HttpContext.Request.Host;

        var randomName = BuildRandomizedDownloadName(material.FileName);
        return Ok(new
        {
            accessUrl = $"{baseUrl}/api/files/access/{token}/{randomName}",
            expiresInMinutes = 10,
            suggestedFileName = randomName
        });
    }

    [HttpPost("institution/{profileId:guid}/access")]
    [Authorize(Roles = "Admin,Institution")]
    public async Task<IActionResult> CreateInstitutionDocumentAccessToken(Guid profileId)
    {
        if (User.IsInRole("Institution"))
        {
            var currentUserId = GetCurrentUserId();
            var profile = await _context.InstitutionProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.ProfileId == profileId);
            if (profile == null)
                return NotFound("Institution profile not found.");
            if (profile.UserId != currentUserId)
                return Forbid();
        }

        var doc = await _context.InstitutionDocuments
            .AsNoTracking()
            .Where(d => d.ProfileId == profileId && d.IsActive && !d.IsDeleted)
            .OrderByDescending(d => d.UploadedAt)
            .FirstOrDefaultAsync();

        if (doc == null)
            return NotFound("No active document found.");

        var filePath = Path.Combine(_environment.ContentRootPath, "Storage", "institution-documents", doc.FileName);
        if (!System.IO.File.Exists(filePath))
            return NotFound("File not found.");

        var token = _fileAccessService.CreateToken(filePath);
        var baseUrl = HttpContext.Request.Scheme + "://" + HttpContext.Request.Host;

        var randomName = BuildRandomizedDownloadName(doc.OriginalFileName);
        return Ok(new
        {
            accessUrl = $"{baseUrl}/api/files/access/{token}/{randomName}",
            expiresInMinutes = 10,
            suggestedFileName = randomName
        });
    }

    [HttpGet("access/{token}")]
    [AllowAnonymous]
    public IActionResult AccessFile(string token)
    {
        if (!_fileAccessService.TryGetPath(token, out var filePath))
            return NotFound();

        if (!System.IO.File.Exists(filePath))
            return NotFound();

        var provider = new FileExtensionContentTypeProvider();
        if (!provider.TryGetContentType(filePath, out var contentType))
            contentType = "application/octet-stream";

        _fileAccessService.Invalidate(token);
        return PhysicalFile(filePath, contentType, enableRangeProcessing: true);
    }

    [HttpGet("access/{token}/{alias}")]
    [AllowAnonymous]
    public IActionResult AccessFileWithAlias(string token, string alias)
    {
        return AccessFile(token);
    }

    private Guid GetCurrentUserId()
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdStr, out var userId))
            throw new UnauthorizedAccessException("Invalid user ID.");
        return userId;
    }

    private UserRole GetCurrentUserRole()
    {
        var roleClaim = User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        if (!Enum.TryParse<UserRole>(roleClaim, out var role))
            throw new UnauthorizedAccessException("Invalid user role.");
        return role;
    }

    private async Task<bool> CanAccessCourseAsync(Models.Course course, Guid userId, UserRole role)
    {
        if (role == UserRole.Admin)
            return true;

        if (role == UserRole.Instructor)
        {
            var isOwner = course.OwnerUserId == userId;
            if (isOwner)
                return true;

            return await _context.CourseInstructors.AsNoTracking()
                .AnyAsync(ci => ci.CourseId == course.CourseId && ci.InstructorId == userId);
        }

        if (role == UserRole.Institution)
        {
            var profile = await _context.InstitutionProfiles.AsNoTracking()
                .FirstOrDefaultAsync(p => p.UserId == userId);
            return profile != null && course.InstitutionId == profile.ProfileId;
        }

        if (role == UserRole.Learner)
        {
            return await _context.Enrollments.AsNoTracking()
                .AnyAsync(e => e.CourseId == course.CourseId
                               && e.LearnerId == userId
                                && (e.EnrollmentStatus == EnrollmentStatus.Active
                                    || e.EnrollmentStatus == EnrollmentStatus.InProgress
                                    || e.EnrollmentStatus == EnrollmentStatus.Completed));
        }

        return false;
    }

    private static string BuildRandomizedDownloadName(string? originalFileName)
    {
        var extension = ".bin";
        if (!string.IsNullOrWhiteSpace(originalFileName))
            extension = Path.GetExtension(originalFileName);

        return $"{Guid.NewGuid():N}{extension}";
    }
}

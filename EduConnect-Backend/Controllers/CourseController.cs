using System.Security.Claims;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduConnect.Controllers;

[Route("api/[controller]")]
[ApiController]

public class CourseController : ControllerBase
{
    private readonly ICourseService _courseService;

    public CourseController(ICourseService courseService)
    {
        _courseService = courseService;
    }

    private Guid GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null)
            throw new UnauthorizedAccessException("Missing user ID claim.");

        return Guid.Parse(userIdClaim.Value);
    }

    private UserRole GetCurrentUserRole()
    {
        var roleClaim = User.FindFirst(ClaimTypes.Role);
        if (roleClaim == null)
            throw new UnauthorizedAccessException("Missing user role claim.");

        if (!Enum.TryParse<UserRole>(roleClaim.Value, out var role))
            throw new UnauthorizedAccessException("Invalid user role claim.");

        return role;
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Instructor,Institution")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> CreateCourse([FromForm] CreateCourseDto createCourseDto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var course = await _courseService.CreateCourseAsync(createCourseDto, userId, role);
        return CreatedAtAction(nameof(GetCourseById), new { id = course.CourseId }, course);
    }

    // GET /api/course/search?q=python&category=AI&maxPrice=100&page=1&pageSize=10
    [HttpGet("search")]
    [AllowAnonymous]
    public async Task<IActionResult> SearchCourses([FromQuery] CourseSearchParams searchParams)
    {
        var result = await _courseService.SearchCoursesAsync(searchParams);
        return Ok(result);
    }

    [HttpGet("featured")]
    [AllowAnonymous]
    public async Task<IActionResult> GetFeatured([FromQuery] int count = 6)
    {
        return Ok(await _courseService.GetFeaturedCoursesAsync(count));
    }

    [HttpPut("{courseId}/publish")]
    [Authorize(Roles = "Admin,Instructor,Institution")]
    public async Task<IActionResult> PublishCourse(Guid courseId)
    {
        var course = await _courseService.PublishCourseAsync(courseId, GetCurrentUserId(), GetCurrentUserRole());
        return Ok(course);
    }

    [HttpPut("{courseId}/unpublish")]
    [Authorize(Roles = "Admin,Instructor,Institution")]
    public async Task<IActionResult> UnpublishCourse(Guid courseId)
    {
        var course = await _courseService.UnpublishCourseAsync(courseId, GetCurrentUserId(), GetCurrentUserRole());
        return Ok(course);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetCourseById([FromRoute] Guid id)
    {
        var course = await _courseService.GetCourseByIdAsync(id);
        return Ok(course);
    }

    [HttpPut("update/{courseId}")]
    [Authorize(Roles = "Admin,Instructor,Institution")]
    public async Task<IActionResult> UpdateCourse(Guid courseId, UpdateCourseDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var result = await _courseService.UpdateCourseAsync(courseId, dto, userId, role);
        return Ok(result);
    }

    [HttpPut("{courseId}/thumbnail")]
    [Authorize(Roles = "Admin,Instructor,Institution")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UpdateCourseThumbnail(Guid courseId, [FromForm] UpdateCourseThumbnailDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var result = await _courseService.UpdateCourseThumbnailAsync(courseId, dto, userId, role);
        return Ok(result);
    }

    [HttpPost("{courseId}/instructors")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> AddInstructor(Guid courseId, AddCourseInstructorDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var result = await _courseService.AddInstructorToCourseAsync(courseId, dto, userId, role);
        return Ok(result);
    }

    [HttpGet("instructor/{instructorId}")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> GetCoursesByInstructorId([FromRoute] Guid instructorId)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var result = await _courseService.GetCoursesByInstructorIdAsync(instructorId, userId, role);
        return Ok(result);
    }

    [HttpGet("{courseId}/instructors")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> GetInstructors(Guid courseId)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var result = await _courseService.GetCourseInstructorsAsync(courseId, userId, role);
        return Ok(result);
    }

    [HttpDelete("{courseId}/instructors/{instructorId}")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> RemoveInstructor(Guid courseId, Guid instructorId)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        await _courseService.RemoveCourseInstructorAsync(courseId, instructorId, userId, role);
        return NoContent();
    }

    // ===================== MODULE =====================

    [HttpPost("module")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> CreateModule(CreateModuleDto createModuleDto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();

        var module = await _courseService.CreateModuleAsync(createModuleDto, userId, role);

        return Ok(module);
    }

    [HttpGet("{courseId}/modules")]
    public async Task<IActionResult> GetCourseModules([FromRoute] Guid courseId)
    {
        return Ok(await _courseService.GetModulesByCourseIdAsync(courseId));
    }

    [HttpPut("update/module/{moduleId}")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> UpdateModule(Guid moduleId, UpdateModuleDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var result = await _courseService.UpdateModuleAsync(moduleId, dto, userId, role);
        return Ok(result);
    }

    [HttpPut("{courseId}/modules/reorder")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> ReorderModules(Guid courseId, ReorderDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        await _courseService.ReorderModulesAsync(courseId, dto, userId, role);
        return NoContent();
    }

    // ===================== LESSON =====================

    [HttpPost("lesson")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> CreateLesson(CreateLessonDto createLessonDto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var lesson = await _courseService.CreateLessonAsync(createLessonDto, userId, role);
        return Ok(lesson);
    }

    [HttpGet("{moduleId}/lessons")]
    public async Task<IActionResult> GetModuleLessons([FromRoute] Guid moduleId)
    {
        return Ok(await _courseService.GetLessonsByModuleIdAsync(moduleId));
    }

    [HttpPut("update/lesson/{lessonId}")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> UpdateLesson(Guid lessonId, UpdateLessonDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var result = await _courseService.UpdateLessonAsync(lessonId, dto, userId, role);
        return Ok(result);
    }

    [HttpPut("module/{moduleId}/lessons/reorder")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> ReorderLessons(Guid moduleId, ReorderDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        await _courseService.ReorderLessonsAsync(moduleId, dto, userId, role);
        return NoContent();
    }

    // ===================== MATERIAL =====================

    [HttpPost("material")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> CreateMaterial([FromForm] CreateMaterialDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var material = await _courseService.CreateMaterialAsync(dto, userId, role);
        return Ok(material);
    }

    [HttpGet("{lessonId}/materials")]
    [Authorize]
    public async Task<IActionResult> GetLessonMaterials(Guid lessonId)
    {
        Guid? learnerId = null;
        UserRole? role = null;
        if (User.IsInRole("Learner"))
        {
            learnerId = GetCurrentUserId();
            role = UserRole.Learner;
        }
        return Ok(await _courseService.GetMaterialsByLessonIdAsync(lessonId, learnerId, role));
    }

    [HttpPut("update/material/{materialId}")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> UpdateMaterial(Guid materialId, UpdateMaterialDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var result = await _courseService.UpdateMaterialAsync(materialId, dto, userId, role);
        return Ok(result);
    }

    [HttpPut("lessons/{lessonId}/materials/reorder")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> ReorderMaterials(Guid lessonId, ReorderDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        await _courseService.ReorderMaterialsAsync(lessonId, dto, userId, role);
        return NoContent();
    }

    [HttpDelete("material/{materialId}")]
    [Authorize(Roles = "Instructor,Institution")]
    public async Task<IActionResult> DeleteMaterial(Guid materialId)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        await _courseService.DeleteMaterialAsync(materialId, userId, role);
        return NoContent();
    }
}
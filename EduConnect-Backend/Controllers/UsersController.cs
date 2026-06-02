using System.Security.Claims;
using EduConnect.Dtos;
using EduConnect.Helpers;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduConnect.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersController(IUserService userService)
    {
        _userService = userService;
    }

    private Guid GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null)
            throw new UnauthorizedAccessException("There is no ID token!");
        return Guid.Parse(userIdClaim.Value);
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAllUsers()
    {
        var users = await _userService.GetAllUsersAsync();
        return Ok(users);
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetUserById([FromRoute] Guid id)
    {
        var user = await _userService.GetUserByIdAsync(id);
        return Ok(user);
    }

    [HttpPut("verify/institution/{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> VerifyInstitution([FromBody] VerifyInstitutionDto dto, [FromRoute] Guid id)
    {
        var adminId = GetCurrentUserId().ToString();
        var institution = await _userService.VerifyInstitutionAsync(dto, id, adminId);
        return Ok(institution);
    }

    [HttpPut("{id}/role")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ChangeRole([FromRoute] Guid id, [FromBody] ChangeUserRoleDto dto)
    {
        try
        {
            var user = await _userService.ChangeUserRoleAsync(id, dto);
            return Ok(user);
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }

    [HttpPut("{id}/reset-password")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AdminResetPassword([FromRoute] Guid id, [FromBody] AdminResetPasswordDto dto)
    {
        try
        {
            await _userService.AdminResetPasswordAsync(id, dto);
            return Ok(ApiResponse<string>.SuccessResponse("Password updated.", "Admin reset"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<string>.ErrorResponse(ex.Message));
        }
    }

    [HttpPut("activate/{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ActivateUser([FromRoute] Guid id)
    {
        await _userService.ActivateUserAsync(id);
        return NoContent();
    }

    [HttpDelete("deactivate/{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeactivateUser([FromRoute] Guid id)
    {
        await _userService.DeactivateUserAsync(id);
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteUser([FromRoute] Guid id)
    {
        try
        {
            await _userService.DeleteUserAsync(id);
            return NoContent();
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("affiliation/request")]
    [Authorize(Roles = "Instructor")]
    public async Task<IActionResult> RequestAffiliation([FromBody] RequestInstitutionAffiliationDto dto)
    {
        try
        {
            var instructorId = GetCurrentUserId();
            var result = await _userService.RequestInstitutionAffiliationAsync(instructorId, dto);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("affiliation/leave")]
    [Authorize(Roles = "Instructor")]
    public async Task<IActionResult> LeaveAffiliation()
    {
        try
        {
            var instructorId = GetCurrentUserId();
            var result = await _userService.LeaveInstitutionAffiliationAsync(instructorId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }

    [HttpGet("me")]
    public async Task<IActionResult> GetCurrentUser()
    {
        try
        {
            var userId = GetCurrentUserId();
            var user = await _userService.GetCurrentUserAsync(userId);

            return Ok(user);
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<object>.ErrorResponse(ex.Message));
        }
    }
}

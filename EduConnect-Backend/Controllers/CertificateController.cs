using EduConnect.Dtos;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CertificateController : ControllerBase
{
    private readonly ICertificateService _certificateService;

    public CertificateController(ICertificateService certificateService)
    {
        _certificateService = certificateService;
    }

    [HttpGet("my")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> GetMyCertificates()
    {
        var learnerId = GetUserId();
        return Ok(await _certificateService.GetCertificatesByLearnerAsync(learnerId));
    }

    [HttpGet("{id}")]
    [Authorize]
    public async Task<IActionResult> GetCertificateById(Guid id)
    {
        var cert = await _certificateService.GetCertificateByIdAsync(id);
        if (cert == null) return NotFound("Certificate not found.");
        return Ok(cert);
    }

    [HttpGet("verify/{code}")]
    [AllowAnonymous]
    public async Task<IActionResult> VerifyCertificate(string code)
    {
        var result = await _certificateService.VerifyCertificateAsync(code);
        if (result == null) return NotFound("No certificate found for this verification code.");
        return Ok(result);
    }

    [HttpGet("eligibility/{courseId}")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> GetEligibility(Guid courseId)
    {
        return Ok(await _certificateService.GetEligibilityAsync(GetUserId(), courseId));
    }

    [HttpPost("issue/{courseId}")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> IssueCertificate(Guid courseId)
    {
        try
        {
            var cert = await _certificateService.IssueCertificateAsync(GetUserId(), courseId);
            return Ok(cert);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("{id}/download")]
    [Authorize(Roles = "Learner")]
    public async Task<IActionResult> DownloadCertificate(Guid id)
    {
        try
        {
            var pdf = await _certificateService.DownloadCertificatePdfAsync(id, GetUserId());
            return File(pdf, "application/pdf", $"certificate-{id}.pdf");
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost]
    [Authorize(Roles = "Instructor,Admin")]
    public async Task<IActionResult> GenerateCertificate([FromBody] GenerateCertificateDto dto)
    {
        var cert = await _certificateService.GenerateCertificateAsync(dto);
        return CreatedAtAction(nameof(GetCertificateById), new { id = cert.CertificateId }, cert);
    }

    private Guid GetUserId()
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.Parse(userIdStr!);
    }
}

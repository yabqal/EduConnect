using EduConnect.Dtos;
using EduConnect.Helpers;
using EduConnect.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EduConnect.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Learner")]
public class PaymentController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    private Guid GetLearnerId()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.Parse(id!);
    }

    [HttpPost("initiate")]
    public async Task<IActionResult> Initiate([FromBody] InitiatePaymentDto dto)
    {
        try
        {
            var result = await _paymentService.InitiatePaymentAsync(GetLearnerId(), dto.CourseId);
            return Ok(ApiResponse<PaymentResponseDto>.SuccessResponse(result, "Payment initiated"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<PaymentResponseDto>.ErrorResponse(ex.Message));
        }
    }

    [HttpGet("{paymentId}")]
    public async Task<IActionResult> GetPayment(Guid paymentId)
    {
        var result = await _paymentService.GetPaymentAsync(paymentId, GetLearnerId());
        if (result == null) return NotFound();
        return Ok(result);
    }

    [HttpPost("{paymentId}/complete")]
    public async Task<IActionResult> Complete(Guid paymentId, [FromBody] CompletePaymentDto dto)
    {
        try
        {
            var result = await _paymentService.CompletePaymentAsync(paymentId, GetLearnerId(), dto);
            return Ok(ApiResponse<PaymentResponseDto>.SuccessResponse(result, "Payment processed"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<PaymentResponseDto>.ErrorResponse(ex.Message));
        }
    }

    [HttpPost("{paymentId}/refund")]
    public async Task<IActionResult> Refund(Guid paymentId)
    {
        try
        {
            var result = await _paymentService.RefundPaymentAsync(paymentId, GetLearnerId());
            return Ok(ApiResponse<PaymentResponseDto>.SuccessResponse(result, "Payment refunded"));
        }
        catch (Exception ex)
        {
            return BadRequest(ApiResponse<PaymentResponseDto>.ErrorResponse(ex.Message));
        }
    }
}

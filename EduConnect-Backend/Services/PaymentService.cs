using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Services;

public class PaymentService : IPaymentService
{
    private readonly IPaymentRepository _paymentRepository;
    private readonly IEnrollmentRepository _enrollmentRepository;
    private readonly ICourseRepository _courseRepository;
    private readonly INotificationService _notificationService;
    private readonly PgDbContext _context;
    private readonly IConfiguration _configuration;

    public PaymentService(
        IPaymentRepository paymentRepository,
        IEnrollmentRepository enrollmentRepository,
        ICourseRepository courseRepository,
        INotificationService notificationService,
        PgDbContext context,
        IConfiguration configuration)
    {
        _paymentRepository = paymentRepository;
        _enrollmentRepository = enrollmentRepository;
        _courseRepository = courseRepository;
        _notificationService = notificationService;
        _context = context;
        _configuration = configuration;
    }

    public async Task<PaymentResponseDto> InitiatePaymentAsync(Guid learnerId, Guid courseId)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId);
        if (course == null)
            throw new KeyNotFoundException("Course not found.");

        if (course.CourseStatus != CourseStatus.Published)
            throw new InvalidOperationException("Course is not available for enrollment.");

        await EnsurePrerequisitesMetAsync(learnerId, course);

        var existing = await _enrollmentRepository.GetByLearnerAndCourseAsync(learnerId, courseId);
        if (existing != null && existing.EnrollmentStatus is EnrollmentStatus.Active or EnrollmentStatus.InProgress or EnrollmentStatus.Completed)
            throw new InvalidOperationException("Already enrolled in this course.");

        if (course.Price <= 0)
            throw new InvalidOperationException("This course is free. Use POST /api/enrollment/enroll instead.");

        var transactionRef = $"EC-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..8].ToUpper()}";

        var enrollment = existing ?? new Enrollment
        {
            LearnerId = learnerId,
            CourseId = courseId,
            EnrollmentStatus = EnrollmentStatus.PendingPayment,
            EnrolledAt = DateTime.UtcNow
        };

        if (existing == null)
            enrollment = await _enrollmentRepository.AddAsync(enrollment);
        else
        {
            enrollment.EnrollmentStatus = EnrollmentStatus.PendingPayment;
            await _enrollmentRepository.UpdateAsync(enrollment);
        }

        var payment = new Payment
        {
            LearnerId = learnerId,
            CourseId = courseId,
            Amount = course.Price,
            Status = PaymentStatus.Pending,
            TransactionReference = transactionRef,
            EnrollmentId = enrollment.EnrollmentId
        };

        await _paymentRepository.CreateAsync(payment);

        return MapPayment(payment, course.Title);
    }

    public async Task<PaymentResponseDto> CompletePaymentAsync(Guid paymentId, Guid learnerId, CompletePaymentDto dto)
    {
        var payment = await _paymentRepository.GetByIdAsync(paymentId);
        if (payment == null || payment.LearnerId != learnerId)
            throw new KeyNotFoundException("Payment not found.");

        if (payment.Status != PaymentStatus.Pending)
            throw new InvalidOperationException("Payment is no longer pending.");

        payment.Status = dto.Outcome switch
        {
            PaymentCompletionOutcome.Success => PaymentStatus.Success,
            PaymentCompletionOutcome.Failed => PaymentStatus.Failed,
            PaymentCompletionOutcome.Timeout => PaymentStatus.Timeout,
            _ => PaymentStatus.Failed
        };
        payment.CompletedAt = DateTime.UtcNow;
        await _paymentRepository.UpdateAsync(payment);

        if (payment.EnrollmentId.HasValue)
        {
            var enrollment = await _enrollmentRepository.GetByIdAsync(payment.EnrollmentId.Value);
            if (enrollment != null)
            {
                if (payment.Status == PaymentStatus.Success)
                {
                    enrollment.EnrollmentStatus = EnrollmentStatus.Active;
                    await _enrollmentRepository.UpdateAsync(enrollment);

                    var course = await _courseRepository.GetCourseByIdAsync(payment.CourseId);
                    await _notificationService.NotifyEnrollmentAsync(learnerId, course?.Title ?? "your course");
                }
                else if (payment.Status is PaymentStatus.Failed or PaymentStatus.Timeout)
                {
                    enrollment.EnrollmentStatus = EnrollmentStatus.Dropped;
                    await _enrollmentRepository.UpdateAsync(enrollment);
                }
            }
        }

        return MapPayment(payment);
    }

    public async Task<PaymentResponseDto?> GetPaymentAsync(Guid paymentId, Guid learnerId)
    {
        var payment = await _paymentRepository.GetByIdAsync(paymentId);
        if (payment == null || payment.LearnerId != learnerId)
            return null;
        return MapPayment(payment);
    }

    public async Task<PaymentResponseDto> RefundPaymentAsync(Guid paymentId, Guid learnerId)
    {
        var payment = await _paymentRepository.GetByIdAsync(paymentId);
        if (payment == null || payment.LearnerId != learnerId)
            throw new KeyNotFoundException("Payment not found.");

        if (payment.Status != PaymentStatus.Success)
            throw new InvalidOperationException("Only successful payments can be refunded.");

        payment.Status = PaymentStatus.Refunded;
        payment.CompletedAt = DateTime.UtcNow;
        await _paymentRepository.UpdateAsync(payment);

        if (payment.EnrollmentId.HasValue)
        {
            var enrollment = await _enrollmentRepository.GetByIdAsync(payment.EnrollmentId.Value);
            if (enrollment != null)
            {
                enrollment.EnrollmentStatus = EnrollmentStatus.Dropped;
                await _enrollmentRepository.UpdateAsync(enrollment);
            }
        }

        return MapPayment(payment);
    }

    private async Task EnsurePrerequisitesMetAsync(Guid learnerId, Course course)
    {
        if (!course.PrerequisiteCourseId.HasValue)
            return;

        var prereqEnrollment = await _enrollmentRepository.GetByLearnerAndCourseAsync(
            learnerId, course.PrerequisiteCourseId.Value);

        if (prereqEnrollment == null
            || prereqEnrollment.EnrollmentStatus is not (EnrollmentStatus.Active or EnrollmentStatus.Completed or EnrollmentStatus.InProgress))
        {
            var prereq = await _courseRepository.GetCourseByIdAsync(course.PrerequisiteCourseId.Value);
            throw new InvalidOperationException(
                $"Complete prerequisite course \"{prereq?.Title ?? "required course"}\" before enrolling.");
        }
    }

    private PaymentResponseDto MapPayment(Payment payment, string? courseTitle = null)
    {
        return new PaymentResponseDto
        {
            PaymentId = payment.PaymentId,
            CourseId = payment.CourseId,
            Amount = payment.Amount,
            Status = payment.Status,
            TransactionReference = payment.TransactionReference,
            EnrollmentId = payment.EnrollmentId
        };
    }
}

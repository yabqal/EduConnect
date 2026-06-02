using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Services;

public class NotificationService : INotificationService
{
    private readonly INotificationRepository _notificationRepository;
    private readonly PgDbContext _context;

    public NotificationService(INotificationRepository notificationRepository, PgDbContext context)
    {
        _notificationRepository = notificationRepository;
        _context = context;
    }

    public async Task<IEnumerable<NotificationResponseDto>> GetMyNotificationsAsync(Guid userId)
    {
        var notifications = await _notificationRepository.GetByUserIdAsync(userId);
        return notifications.Select(n => new NotificationResponseDto
        {
            NotificationId = n.NotificationId,
            Title = n.Title,
            Message = n.Message,
            Type = n.Type,
            IsRead = n.IsRead,
            CreatedAt = n.CreatedAt
        });
    }

    public async Task MarkAsReadAsync(Guid notificationId)
    {
        await _notificationRepository.MarkAsReadAsync(notificationId);
    }

    public async Task MarkAllAsReadAsync(Guid userId)
    {
        await _notificationRepository.MarkAllAsReadAsync(userId);
    }

    public async Task NotifyEnrollmentAsync(Guid learnerId, string courseTitle)
    {
        await NotifyUserAsync(learnerId, "Enrollment Confirmed",
            $"You have successfully enrolled in \"{courseTitle}\".", NotificationType.Enrollment);
    }

    public async Task NotifySessionScheduledAsync(IEnumerable<Guid> learnerIds, string courseTitle, DateTime sessionTime)
    {
        foreach (var learnerId in learnerIds)
        {
            await NotifyUserAsync(learnerId, "Class Scheduled",
                $"A live session for \"{courseTitle}\" is scheduled on {sessionTime:dddd, MMM dd yyyy} at {sessionTime:HH:mm} UTC.",
                NotificationType.SessionScheduled);
        }
    }

    public async Task NotifyAssessmentGradedAsync(Guid learnerId, string assessmentTitle, double score)
    {
        await NotifyUserAsync(learnerId, "Assessment Graded",
            $"Your submission for \"{assessmentTitle}\" has been graded. Score: {score}.",
            NotificationType.AssessmentGraded);
    }

    public async Task NotifyCertificateIssuedAsync(Guid learnerId, string courseTitle, string verificationCode)
    {
        await NotifyUserAsync(learnerId, "Certificate Issued",
            $"Your certificate for \"{courseTitle}\" is ready. Verification code: {verificationCode}.",
            NotificationType.CertificateIssued);
    }

    public async Task NotifyAdminsAsync(string title, string message, NotificationType type)
    {
        var adminIds = await _context.Users
            .AsNoTracking()
            .Where(u => u.Role == UserRole.Admin && u.IsActive)
            .Select(u => u.Id)
            .ToListAsync();

        foreach (var adminId in adminIds)
            await NotifyUserAsync(adminId, title, message, type);
    }

    public async Task NotifyUserAsync(Guid userId, string title, string message, NotificationType type)
    {
        await _notificationRepository.CreateAsync(new Notification
        {
            UserId = userId,
            Title = title,
            Message = message,
            Type = type
        });
    }

    public async Task NotifyInstitutionVerificationSubmittedAsync(string organizationName)
    {
        await NotifyAdminsAsync(
            "Institution Verification Pending",
            $"\"{organizationName}\" submitted accreditation documents for review.",
            NotificationType.InstitutionVerification);
    }

    public async Task NotifyInstitutionReviewedAsync(Guid institutionUserId, InstitutionStatus status)
    {
        var message = status switch
        {
            InstitutionStatus.Verified => "Your institution has been verified. You can now manage instructors and courses.",
            InstitutionStatus.Rejected => "Your institution verification was rejected. Contact support or resubmit documents.",
            _ => "Your institution verification status was updated."
        };

        await NotifyUserAsync(institutionUserId, "Institution Verification Update", message, NotificationType.InstitutionReviewed);
    }

    public async Task NotifyInstructorAffiliationReviewedAsync(Guid instructorId, InstitutionStatus status, string organizationName)
    {
        var message = status switch
        {
            InstitutionStatus.Verified => $"You are now affiliated with \"{organizationName}\" and can create courses.",
            InstitutionStatus.Rejected => $"Your affiliation request with \"{organizationName}\" was declined.",
            _ => $"Your affiliation status with \"{organizationName}\" was updated."
        };

        await NotifyUserAsync(instructorId, "Instructor Affiliation Update", message, NotificationType.InstructorAffiliation);
    }
}

using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface INotificationService
{
    Task<IEnumerable<NotificationResponseDto>> GetMyNotificationsAsync(Guid userId);
    Task MarkAsReadAsync(Guid notificationId);
    Task MarkAllAsReadAsync(Guid userId);

    // Internal triggers — called by other services
    Task NotifyEnrollmentAsync(Guid learnerId, string courseTitle);
    Task NotifySessionScheduledAsync(IEnumerable<Guid> learnerIds, string courseTitle, DateTime sessionTime);
    Task NotifyAssessmentGradedAsync(Guid learnerId, string assessmentTitle, double score);
    Task NotifyCertificateIssuedAsync(Guid learnerId, string courseTitle, string verificationCode);
    Task NotifyAdminsAsync(string title, string message, NotificationType type);
    Task NotifyUserAsync(Guid userId, string title, string message, NotificationType type);
    Task NotifyInstitutionVerificationSubmittedAsync(string organizationName);
    Task NotifyInstitutionReviewedAsync(Guid institutionUserId, InstitutionStatus status);
    Task NotifyInstructorAffiliationReviewedAsync(Guid instructorId, InstitutionStatus status, string organizationName);
}

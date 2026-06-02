using System.Text.Json;
using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using QRCoder;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace EduConnect.Services;

public class CertificateService : ICertificateService
{
    private readonly ICertificateRepository _certificateRepository;
    private readonly INotificationService _notificationService;
    private readonly PgDbContext _context;
    private readonly IConfiguration _configuration;

    public CertificateService(
        ICertificateRepository certificateRepository,
        INotificationService notificationService,
        PgDbContext context,
        IConfiguration configuration)
    {
        _certificateRepository = certificateRepository;
        _notificationService = notificationService;
        _context = context;
        _configuration = configuration;
        QuestPDF.Settings.License = LicenseType.Community;
    }

    public async Task<IEnumerable<Certificate>> GetCertificatesByLearnerAsync(Guid learnerId)
        => await _certificateRepository.GetByLearnerIdAsync(learnerId);

    public async Task<Certificate?> GetCertificateByIdAsync(Guid id)
        => await _certificateRepository.GetByIdAsync(id);

    public async Task<CertificateVerificationDto?> VerifyCertificateAsync(string verificationCode)
    {
        var cert = await _certificateRepository.GetByVerificationCodeAsync(verificationCode);
        if (cert == null) return null;

        var learner = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == cert.LearnerId);
        var course = await _context.Courses.AsNoTracking().FirstOrDefaultAsync(c => c.CourseId == cert.CourseId);
        string? institutionName = null;
        if (course?.InstitutionId != null)
        {
            institutionName = await _context.InstitutionProfiles
                .Where(p => p.ProfileId == course.InstitutionId)
                .Select(p => p.OrganizationName)
                .FirstOrDefaultAsync();
        }

        return new CertificateVerificationDto
        {
            IsValid = true,
            VerificationCode = cert.VerificationCode,
            LearnerName = learner?.FullName ?? "Unknown",
            CourseTitle = course?.Title ?? "Unknown Course",
            InstitutionName = institutionName,
            IssueDate = cert.IssueDate,
            VerifyUrl = BuildVerifyUrl(cert.VerificationCode)
        };
    }

    public async Task<CertificateEligibilityDto> GetEligibilityAsync(Guid learnerId, Guid courseId)
    {
        var existing = await _context.Certificates
            .FirstOrDefaultAsync(c => c.LearnerId == learnerId && c.CourseId == courseId);

        var missing = await GetMissingRequirementsAsync(learnerId, courseId);

        return new CertificateEligibilityDto
        {
            IsEligible = missing.Count == 0,
            MissingRequirements = missing,
            ExistingCertificateId = existing?.CertificateId
        };
    }

    public async Task<Certificate> IssueCertificateAsync(Guid learnerId, Guid courseId)
    {
        var eligibility = await GetEligibilityAsync(learnerId, courseId);
        if (!eligibility.IsEligible)
            throw new InvalidOperationException(string.Join("; ", eligibility.MissingRequirements));

        if (eligibility.ExistingCertificateId.HasValue)
        {
            return (await _certificateRepository.GetByIdAsync(eligibility.ExistingCertificateId.Value))!;
        }

        var course = await _context.Courses.AsNoTracking().FirstAsync(c => c.CourseId == courseId);
        return await GenerateCertificateAsync(new GenerateCertificateDto
        {
            LearnerId = learnerId,
            CourseId = courseId,
            CourseTitle = course.Title
        });
    }

    public async Task<Certificate> GenerateCertificateAsync(GenerateCertificateDto dto)
    {
        var code = Guid.NewGuid().ToString("N")[..8].ToUpper();
        var verifyUrl = BuildVerifyUrl(code);

        var certificate = new Certificate
        {
            CourseId = dto.CourseId,
            LearnerId = dto.LearnerId,
            CertificateUrl = verifyUrl,
            VerificationCode = code,
            IssueDate = DateTime.UtcNow
        };

        var created = await _certificateRepository.CreateAsync(certificate);
        await _notificationService.NotifyCertificateIssuedAsync(dto.LearnerId, dto.CourseTitle, code);
        return created;
    }

    public async Task<byte[]> DownloadCertificatePdfAsync(Guid certificateId, Guid learnerId)
    {
        var cert = await _certificateRepository.GetByIdAsync(certificateId)
            ?? throw new KeyNotFoundException("Certificate not found.");

        if (cert.LearnerId != learnerId)
            throw new UnauthorizedAccessException("Not your certificate.");

        var learner = await _context.Users.AsNoTracking().FirstAsync(u => u.Id == cert.LearnerId);
        var course = await _context.Courses.AsNoTracking().FirstAsync(c => c.CourseId == cert.CourseId);
        var verifyUrl = BuildVerifyUrl(cert.VerificationCode);

        using var qrGenerator = new QRCodeGenerator();
        var qrData = qrGenerator.CreateQrCode(verifyUrl, QRCodeGenerator.ECCLevel.Q);
        var qrCode = new PngByteQRCode(qrData);
        var qrBytes = qrCode.GetGraphic(8);

        var pdf = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(30);
                page.PageColor("#F8F6F1");

                page.Content()
                    .Border(2)
                    .BorderColor(Colors.Blue.Darken2)
                    .Padding(12)
                    .Column(column =>
                    {
                        column.Item()
                            .Border(1)
                            .BorderColor("#D6D3D1")
                            .Padding(40)
                            .Layers(layers =>
                            {
                                // WATERMARK
                                layers.Layer()
                                    .AlignCenter()
                                    .AlignMiddle()
                                    .Text("EDUCONNECT")
                                    .FontSize(80)
                                    .Bold()
                                    .FontColor("#f3f0eb");

                                // MAIN CONTENT
                                layers.PrimaryLayer().Column(content =>
                                {
                                    content.Spacing(10);

                                    // content.Item()
                                    //     .AlignCenter()
                                    //     .Text("EduConnect")
                                    //     .FontSize(22)
                                    //     .Bold()
                                    //     .FontColor(Colors.Blue.Darken3);

                                    content.Item()
                                        .AlignCenter()
                                        .Text("CERTIFICATE")
                                        .FontSize(24)
                                        .Bold();

                                    content.Item()
                                        .AlignCenter()
                                        .Text("OF COMPLETION")
                                        .FontSize(14)
                                        .SemiBold()
                                        .FontColor("#6B7280");

                                    content.Item()
                                        .PaddingVertical(12)
                                        .AlignCenter()
                                        .Width(140)
                                        .LineHorizontal(2)
                                        .LineColor(Colors.Blue.Medium);

                                    content.Item()
                                        .PaddingTop(10)
                                        .AlignCenter()
                                        .Text("This certificate is proudly presented to")
                                        .FontSize(14)
                                        .FontColor("#4B5563");

                                    content.Item()
                                        .PaddingTop(4)
                                        .AlignCenter()
                                        .Text(learner.FullName)
                                        .FontSize(32)
                                        .Bold();

                                    content.Item()
                                        .AlignCenter()
                                        .Width(320)
                                        .LineHorizontal(1.5f)
                                        .LineColor("#9CA3AF");

                                    content.Item()
                                        .PaddingTop(20)
                                        .AlignCenter()
                                        .Text(text =>
                                        {
                                            text.Span("for successfully completing the course ")
                                                .FontColor("#4B5563");

                                            text.Span($"\"{course.Title}\"")
                                                .Bold()
                                                .FontColor(Colors.Blue.Darken2);
                                        });

                                    content.Item()
                                        .PaddingTop(4)
                                        .AlignCenter()
                                        .Text($"Issued on {cert.IssueDate:MMMM dd, yyyy}")
                                        .FontColor("#6B7280");

                                    // SIGNATURE + QR ROW
                                    content.Item()
                                        .PaddingTop(20)
                                        .Row(row =>
                                        {
                                            row.RelativeItem().Column(col =>
                                            {
                                                col.Item()
                                                    .AlignMiddle()
                                                    .AlignLeft()
                                                    .Width(180)
                                                    .LineHorizontal(1);
                                                    

                                                col.Item()
                                                    .AlignMiddle()
                                                    .AlignLeft()
                                                    .PaddingTop(5)
                                                    .Text("EduConnect")
                                                    .FontSize(13)
                                                    .FontColor("#6B7280");
                                            });

                                            row.RelativeItem().Column(col =>
                                            {
                                                col.Item()
                                                    .PaddingTop(4)
                                                    .AlignCenter()
                                                    .AlignMiddle()
                                                    .Text($"Verification Code: {cert.VerificationCode}")
                                                    .FontSize(11)
                                                    .FontColor("#9CA3AF");

                                                col.Item()
                                                    .AlignCenter()
                                                    .AlignMiddle()
                                                    .Text(verifyUrl)
                                                    .FontSize(10)
                                                    .FontColor(Colors.Blue.Medium);
                                            });

                                            

                                            row.ConstantItem(100)
                                                .AlignRight()
                                                .Height(100)
                                                .Image(qrBytes);
                                        });

                                    
                                });
                            });
                    });
            });
        }).GeneratePdf();

        return pdf;
    }

    private async Task<List<string>> GetMissingRequirementsAsync(Guid learnerId, Guid courseId)
    {
        var missing = new List<string>();

        var totalLessons = await _context.Lessons
            .Where(l => _context.Modules.Where(m => m.CourseId == courseId).Select(m => m.ModuleId).Contains(l.ModuleId))
            .CountAsync();

        var completed = await _context.LessonProgresses
            .CountAsync(p => p.LearnerId == learnerId && p.CourseId == courseId && p.IsCompleted);

        if (totalLessons > 0 && completed < totalLessons)
            missing.Add($"Complete all lessons ({completed}/{totalLessons}).");

        var assessments = await _context.Assessments
            .Where(a => a.CourseId == courseId && a.AssessmentStatus == AssessmentStatus.Published)
            .ToListAsync();

        foreach (var assessment in assessments)
        {
            var passed = await _context.Submissions.AnyAsync(s =>
                s.LearnerId == learnerId &&
                s.AssessmentId == assessment.AssessmentId &&
                s.Score >= assessment.PassingScore);

            if (!passed)
                missing.Add($"Pass assessment: {assessment.Title}");
        }

        return missing;
    }

    private string BuildVerifyUrl(string code)
    {
        var baseUrl = _configuration["App:PublicBaseUrl"] ?? "http://localhost:5001";
        return $"{baseUrl}/api/certificate/verify/{code}";
    }
}

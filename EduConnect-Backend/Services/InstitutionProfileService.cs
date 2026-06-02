using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using EduConnect.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using System.Security.Cryptography;

namespace EduConnect.Services;

public class InstitutionProfileService : IInstitutionProfileService
{
    private readonly IInstitutionProfileRepository _institutionProfileRepository;
    private readonly IUserRepository _userRepository;
    private readonly IFileStorageService _fileStorageService;
    private readonly INotificationService _notificationService;
    private readonly ICourseRepository _courseRepository;
    private readonly IEnrollmentRepository _enrollmentRepository;
    private readonly PgDbContext _context;

    private static readonly string[] AllowedDocumentTypes =
        ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    private const long MaxDocumentBytes = 10 * 1024 * 1024;

    public InstitutionProfileService(
        IInstitutionProfileRepository institutionProfileRepository,
        IUserRepository userRepository,
        IFileStorageService fileStorageService,
        INotificationService notificationService,
        ICourseRepository courseRepository,
        IEnrollmentRepository enrollmentRepository,
        PgDbContext context)
    {
        _institutionProfileRepository = institutionProfileRepository;
        _userRepository = userRepository;
        _fileStorageService = fileStorageService;
        _notificationService = notificationService;
        _courseRepository = courseRepository;
        _enrollmentRepository = enrollmentRepository;
        _context = context;
    }

    public async Task<IEnumerable<InstitutionProfile>> GetAllProfilesAsync()
        => (await _institutionProfileRepository.GetAllAsync())
            .Select(NormalizeDocumentUrl)
            .OfType<InstitutionProfile>()
            .ToList();

    public async Task<InstitutionProfile?> GetProfileByIdAsync(Guid id)
        => NormalizeDocumentUrl(await _institutionProfileRepository.GetByIdAsync(id));

    public async Task<InstitutionProfile?> GetProfileByUserIdAsync(Guid userId)
        => NormalizeDocumentUrl(await _institutionProfileRepository.GetByUserIdAsync(userId));

    public async Task<InstitutionProfile> SubmitVerificationAsync(Guid userId, SubmitVerificationDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.DocumentUrl))
            throw new InvalidOperationException("Document URL or file upload is required.");

        var profile = await UpsertProfileAsync(userId, dto);
        profile.DocumentUrl = dto.DocumentUrl;

        var updated = await _institutionProfileRepository.UpdateAsync(profile);
        await _notificationService.NotifyInstitutionVerificationSubmittedAsync(dto.OrganizationName);
        return updated;
    }

    public async Task<InstitutionProfile> SubmitVerificationWithDocumentAsync(Guid userId, SubmitVerificationDto dto, IFormFile document)
    {
        ValidateDocument(document);

        var profile = await UpsertProfileAsync(userId, dto);
        var documentRecord = await UpsertInstitutionDocumentAsync(profile.ProfileId, document);
        profile.DocumentUrl = $"/institution-documents/{documentRecord.FileName}";

        var updated = await _institutionProfileRepository.UpdateAsync(profile);
        await _notificationService.NotifyInstitutionVerificationSubmittedAsync(dto.OrganizationName);
        return updated;
    }

    public async Task<bool> IsActiveDocumentAsync(Guid profileId, string fileName)
    {
        return await _context.InstitutionDocuments
            .AsNoTracking()
            .AnyAsync(d => d.ProfileId == profileId && d.FileName == fileName && d.IsActive && !d.IsDeleted);
    }

    public async Task<InstitutionProfile> ReviewInstitutionAsync(Guid id, string reviewerName, ReviewInstitutionDto dto)
    {
        var profile = await _institutionProfileRepository.GetByIdAsync(id);
        if (profile == null)
            throw new KeyNotFoundException("Profile not found.");

        profile.Status = dto.Status;
        profile.ReviewedAt = DateTime.UtcNow;
        profile.ReviewedBy = reviewerName;

        var updatedProfile = await _institutionProfileRepository.UpdateAsync(profile);

        var user = await _userRepository.GetUserByIdAsync(profile.UserId);
        if (user != null)
        {
            user.Verified = dto.Status;
            user.VerifiedBy = reviewerName;
            user.UpdatedAt = DateTime.UtcNow;
            await _userRepository.UpdateUserAsync(user);
        }

        await _notificationService.NotifyInstitutionReviewedAsync(profile.UserId, dto.Status);

        return updatedProfile;
    }

    public async Task<UserResponseDto> ReviewInstructorAsync(Guid institutionUserId, Guid instructorId, ReviewInstructorDto dto)
    {
        var profile = await _institutionProfileRepository.GetByUserIdAsync(institutionUserId);
        if (profile == null)
            throw new KeyNotFoundException("Institution profile not found.");

        if (profile.Status != InstitutionStatus.Verified)
            throw new UnauthorizedAccessException("Institution must be verified to manage instructors.");

        var instructor = await _userRepository.GetUserByIdAsync(instructorId);
        if (instructor == null || instructor.Role != UserRole.Instructor)
            throw new KeyNotFoundException("Instructor not found.");

        if (dto.Status == InstitutionStatus.Verified)
        {
            if (instructor.InstitutionProfileId.HasValue && instructor.InstitutionProfileId != profile.ProfileId)
                throw new InvalidOperationException("Instructor is already affiliated with another institution.");

            instructor.InstitutionProfileId = profile.ProfileId;
            instructor.Verified = InstitutionStatus.Verified;
            instructor.VerifiedBy = profile.OrganizationName;
        }
        else
        {
            if (instructor.InstitutionProfileId == profile.ProfileId)
                instructor.InstitutionProfileId = null;

            instructor.Verified = dto.Status;
            instructor.VerifiedBy = profile.OrganizationName;
        }

        instructor.UpdatedAt = DateTime.UtcNow;
        await _userRepository.UpdateUserAsync(instructor);

        await _notificationService.NotifyInstructorAffiliationReviewedAsync(
            instructor.Id, dto.Status, profile.OrganizationName);

        return MapUser(instructor);
    }

    private async Task<InstitutionProfile> UpsertProfileAsync(Guid userId, SubmitVerificationDto dto)
    {
        var user = await _userRepository.GetUserByIdAsync(userId);
        if (user == null || user.Role != UserRole.Institution)
            throw new UnauthorizedAccessException("Only institution accounts can submit verification.");

        var existing = await _institutionProfileRepository.GetByUserIdAsync(userId);
        if (existing != null)
        {
            existing.OrganizationName = dto.OrganizationName;
            existing.Description = dto.Description;
            existing.Status = InstitutionStatus.Pending;
            existing.SubmittedAt = DateTime.UtcNow;
            existing.ReviewedAt = null;
            existing.ReviewedBy = null;
            return await _institutionProfileRepository.UpdateAsync(existing);
        }

        var profile = new InstitutionProfile
        {
            UserId = userId,
            OrganizationName = dto.OrganizationName,
            Description = dto.Description,
            Status = InstitutionStatus.Pending
        };

        return await _institutionProfileRepository.CreateAsync(profile);
    }

    private async Task<InstitutionDocument> UpsertInstitutionDocumentAsync(Guid profileId, IFormFile document)
    {
        var fileHash = await ComputeDocumentHashAsync(document);

        var existing = await _context.InstitutionDocuments
            .FirstOrDefaultAsync(d => d.ProfileId == profileId && d.FileHash == fileHash && !d.IsDeleted);

        if (existing != null)
        {
            await DeactivateActiveDocumentsAsync(profileId, existing.DocumentId);
            existing.IsActive = true;
            existing.ReplacedAt = null;
            existing.DeletedAt = null;
            await _context.SaveChangesAsync();
            return existing;
        }

        var (contentUrl, originalName, fileSize, mimeType) =
            await _fileStorageService.SaveFileAsync(document, "institution-documents");

        await DeactivateActiveDocumentsAsync(profileId, null);

        var record = new InstitutionDocument
        {
            ProfileId = profileId,
            FileName = contentUrl,
            OriginalFileName = originalName,
            FileHash = fileHash,
            FileSize = fileSize,
            MimeType = mimeType,
            IsActive = true,
            IsDeleted = false,
            UploadedAt = DateTime.UtcNow
        };

        _context.InstitutionDocuments.Add(record);
        await _context.SaveChangesAsync();
        return record;
    }

    private async Task DeactivateActiveDocumentsAsync(Guid profileId, Guid? exceptDocumentId)
    {
        var activeDocs = await _context.InstitutionDocuments
            .Where(d => d.ProfileId == profileId && d.IsActive && !d.IsDeleted)
            .ToListAsync();

        foreach (var doc in activeDocs)
        {
            if (exceptDocumentId.HasValue && doc.DocumentId == exceptDocumentId.Value)
                continue;

            doc.IsActive = false;
            doc.ReplacedAt = DateTime.UtcNow;
        }

        if (activeDocs.Count > 0)
            await _context.SaveChangesAsync();
    }

    private static async Task<string> ComputeDocumentHashAsync(IFormFile file)
    {
        using var sha = SHA256.Create();
        await using var stream = file.OpenReadStream();
        var hash = await sha.ComputeHashAsync(stream);
        return Convert.ToHexString(hash);
    }

    private static void ValidateDocument(IFormFile file)
    {
        if (file.Length == 0)
            throw new InvalidOperationException("Document file is empty.");

        if (file.Length > MaxDocumentBytes)
            throw new InvalidOperationException("Document must be 10 MB or smaller.");

        if (!AllowedDocumentTypes.Contains(file.ContentType, StringComparer.OrdinalIgnoreCase))
            throw new InvalidOperationException("Allowed document types: PDF, JPEG, PNG, WEBP.");
    }

    private static UserResponseDto MapUser(User user) => new()
    {
        Id = user.Id.ToString(),
        FullName = user.FullName,
        Email = user.Email,
        Role = user.Role,
        Verified = user.Verified,
        VerifiedBy = user.VerifiedBy,
        InstitutionProfileId = user.InstitutionProfileId,
        IsActive = user.IsActive,
        CreatedAt = user.CreatedAt,
        UpdatedAt = user.UpdatedAt
    };

    private static InstitutionProfile? NormalizeDocumentUrl(InstitutionProfile? profile)
    {
        if (profile == null || string.IsNullOrWhiteSpace(profile.DocumentUrl))
            return profile;

        if (!profile.DocumentUrl.StartsWith("/api/institution/", StringComparison.OrdinalIgnoreCase))
            return profile;

        var fileName = Path.GetFileName(profile.DocumentUrl);
        if (string.IsNullOrWhiteSpace(fileName))
            return profile;

        profile.DocumentUrl = $"/institution-documents/{fileName}";
        return profile;
    }

    public async Task<InstitutionStatsDto> GetInstitutionStatsAsync(Guid userId)
    {
        var profile = await _institutionProfileRepository.GetByUserIdAsync(userId);
        if (profile == null)
            throw new KeyNotFoundException("Institution profile not found.");

        // Courses belonging to this institution
        var allCourses = await _courseRepository.GetAllCoursesAsync();
        var myCourses = allCourses.Where(c => c.InstitutionId == profile.ProfileId).ToList();

        // Instructor counts
        var instructors = await _userRepository.GetInstructorsByInstitutionProfileIdAsync(profile.ProfileId);

        // Enrollment counts
        var enrollmentCount = 0;
        foreach (var c in myCourses)
        {
            var enrolls = await _enrollmentRepository.GetByCourseIdAsync(c.CourseId);
            enrollmentCount += enrolls.Count(e => e.EnrollmentStatus != EnrollmentStatus.PendingPayment);
        }

        // Pending instructor reviews
        var pendingInstructorReviews = instructors.Count(i => i.Verified == InstitutionStatus.Pending);

        // Revenue (if payments table exists)
        double totalRevenue = 0.0;
        try
        {
            var courseIds = myCourses.Select(c => c.CourseId).ToList();
            totalRevenue = await _context.Payments
                .Where(p => courseIds.Contains(p.CourseId) && p.Status == PaymentStatus.Success)
                .SumAsync(p => p.Amount);
        }
        catch (Npgsql.PostgresException ex) when (ex.SqlState == "42P01")
        {
            // Payments table missing — return zero revenue defensively
            totalRevenue = 0.0;
        }

        var dto = new InstitutionStatsDto
        {
            InstitutionProfileId = profile.ProfileId,
            OrganizationName = profile.OrganizationName,
            Status = profile.Status,
            CourseCount = myCourses.Count,
            InstructorCount = instructors.Count,
            ActiveEnrollments = enrollmentCount,
            PendingInstructorReviews = pendingInstructorReviews,
            TotalRevenue = totalRevenue
        };

        return dto;
    }
}

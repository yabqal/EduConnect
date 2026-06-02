using EduConnect.Data;
using EduConnect.Enums;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Services;

public class RetentionCleanupService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<RetentionCleanupService> _logger;

    public RetentionCleanupService(
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<RetentionCleanupService> logger)
    {
        _scopeFactory = scopeFactory;
        _configuration = configuration;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CleanupAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Retention cleanup failed.");
            }

            await Task.Delay(TimeSpan.FromHours(12), stoppingToken);
        }
    }

    private async Task CleanupAsync(CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<PgDbContext>();
        var env = scope.ServiceProvider.GetRequiredService<IWebHostEnvironment>();

        // Cleanup soft-deleted domain records (except institution documents).
        var softDeleteDays = 30;
        if (int.TryParse(_configuration["Retention:SoftDeleteDays"], out var configuredSoftDeleteDays))
            softDeleteDays = configuredSoftDeleteDays;

        var softDeleteCutoff = DateTime.UtcNow.AddDays(-softDeleteDays);

        // 1) Purge soft-deleted materials
        var materials = await context.Materials
            .IgnoreQueryFilters()
            .Where(m => m.MaterialStatus == MaterialStatus.Deleted
                        && m.DeletedAt.HasValue
                        && m.DeletedAt.Value <= softDeleteCutoff)
            .ToListAsync(cancellationToken);

        foreach (var material in materials)
            TryDeleteMaterialFile(env, material);

        if (materials.Count > 0)
            context.Materials.RemoveRange(materials);

        // 2) Purge soft-deleted courses (cascade removes linked modules/lessons/etc)
        var courses = await context.Courses
            .IgnoreQueryFilters()
            .Where(c => c.CourseStatus == CourseStatus.Deleted
                        && c.DeletedAt.HasValue
                        && c.DeletedAt.Value <= softDeleteCutoff)
            .ToListAsync(cancellationToken);

        if (courses.Count > 0)
            context.Courses.RemoveRange(courses);

        // NOTE: Institution documents are intentionally excluded from hard cleanup.

        // 3) Cleanup transient/security artifacts (OTP and reset tokens)
        var tokenDays = 14;
        if (int.TryParse(_configuration["Retention:TokenCleanupDays"], out var configuredTokenDays))
            tokenDays = configuredTokenDays;

        var cutoff = DateTime.UtcNow.AddDays(-tokenDays);
        var now = DateTime.UtcNow;

        var verificationCodes = await context.VerificationCodes
            .Where(v => v.ExpiresAt <= now || (v.UsedAt.HasValue && v.UsedAt.Value <= cutoff))
            .ToListAsync(cancellationToken);

        var passwordResetTokens = await context.PasswordResetTokens
            .Where(t => t.ExpiresAt <= now || (t.UsedAt.HasValue && t.UsedAt.Value <= cutoff))
            .ToListAsync(cancellationToken);

        if (verificationCodes.Count > 0)
            context.VerificationCodes.RemoveRange(verificationCodes);

        if (passwordResetTokens.Count > 0)
            context.PasswordResetTokens.RemoveRange(passwordResetTokens);

        if (materials.Count > 0 || courses.Count > 0 || verificationCodes.Count > 0 || passwordResetTokens.Count > 0)
        {
            await context.SaveChangesAsync(cancellationToken);
            _logger.LogInformation(
                "Retention cleanup removed {MaterialCount} materials, {CourseCount} courses, {VerificationCodeCount} verification codes and {PasswordResetTokenCount} reset tokens.",
                materials.Count,
                courses.Count,
                verificationCodes.Count,
                passwordResetTokens.Count);
        }
    }

    private static void TryDeleteMaterialFile(IWebHostEnvironment env, Models.Material material)
    {
        if (string.IsNullOrWhiteSpace(material.ContentUrl))
            return;

        var folder = material.MaterialType switch
        {
            MaterialType.Video => "videos",
            MaterialType.Image => "images",
            MaterialType.File => "documents",
            // MaterialType.Quiz => "documents",
            _ => "others"
        };

        var filePath = Path.Combine(env.ContentRootPath, "Storage", folder, material.ContentUrl);
        if (File.Exists(filePath))
            File.Delete(filePath);
    }
}

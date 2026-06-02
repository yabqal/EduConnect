using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace EduConnect.Services;

public class RecommendationService : IRecommendationService
{
    private readonly PgDbContext _context;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;

    public RecommendationService(
        PgDbContext context,
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration)
    {
        _context = context;
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
    }

    public async Task<IEnumerable<RecommendedCourseDto>> GetRecommendationsAsync(Guid learnerId, int topN = 5)
    {
        // Try Python microservice first
        try
        {
            var pythonUrl = _configuration["RecommendationService:BaseUrl"] ?? "http://localhost:8000";
            var client = _httpClientFactory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(5);

            var response = await client.GetAsync($"{pythonUrl}/recommend/{learnerId}?top_n={topN}");

            if (response.IsSuccessStatusCode)
            {
                var json = await response.Content.ReadAsStringAsync();
                var result = JsonSerializer.Deserialize<PythonRecommendResponse>(json,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

                if (result?.Recommendations != null && result.Recommendations.Any())
                    return result.Recommendations.Select(r => new RecommendedCourseDto
                    {
                        CourseId = Guid.Parse(r.CourseId),
                        Title = r.Title,
                        Description = r.Description,
                        Category = r.Category,
                        Price = r.Price,
                        Mode = r.Mode,
                        ReasonForRecommendation = r.Reason
                    });
            }
        }
        catch
        {
            // Python service unavailable — fall through to rule-based fallback
        }

        return await FallbackRuleBasedAsync(learnerId, topN);
    }

    public async Task TrackInteractionAsync(Guid learnerId, Guid? courseId, string? category, string interactionType)
    {
        if (string.IsNullOrWhiteSpace(category) && courseId.HasValue)
        {
            category = await _context.Courses
                .Where(c => c.CourseId == courseId.Value)
                .Select(c => c.Category)
                .FirstOrDefaultAsync();
        }

        _context.LearnerInteractions.Add(new Models.LearnerInteraction
        {
            LearnerId = learnerId,
            CourseId = courseId,
            Category = category ?? string.Empty,
            InteractionType = interactionType,
            CreatedAt = DateTime.UtcNow
        });
        await _context.SaveChangesAsync();
    }

    // Rule-based fallback: interactions + same-category + popular fill
    private async Task<IEnumerable<RecommendedCourseDto>> FallbackRuleBasedAsync(Guid learnerId, int topN)
    {
        var interactionCategories = await _context.LearnerInteractions
            .Where(i => i.LearnerId == learnerId)
            .OrderByDescending(i => i.CreatedAt)
            .Select(i => i.Category)
            .Where(c => c != "")
            .Distinct()
            .Take(5)
            .ToListAsync();

        var enrolledCourseIds = await _context.Enrollments
            .Where(e => e.LearnerId == learnerId)
            .Select(e => e.CourseId)
            .ToListAsync();

        var enrolledCategories = await _context.Courses
            .Where(c => enrolledCourseIds.Contains(c.CourseId))
            .Select(c => c.Category)
            .Distinct()
            .ToListAsync();

        var preferredCategories = interactionCategories
            .Union(enrolledCategories)
            .Distinct()
            .ToList();

        var recommendations = await _context.Courses
            .Where(c =>
                !enrolledCourseIds.Contains(c.CourseId) &&
                c.CourseStatus == CourseStatus.Published &&
                preferredCategories.Contains(c.Category))
            .Select(c => new RecommendedCourseDto
            {
                CourseId = c.CourseId,
                Title = c.Title,
                Description = c.Description,
                Category = c.Category,
                Price = c.Price,
                Mode = c.Mode.ToString(),
                ReasonForRecommendation = $"Based on your interest in {c.Category}"
            })
            .Take(topN)
            .ToListAsync();

        if (recommendations.Count < topN)
        {
            var existing = recommendations.Select(r => r.CourseId).ToList();
            var fill = await _context.Courses
                .Where(c =>
                    !enrolledCourseIds.Contains(c.CourseId) &&
                    !existing.Contains(c.CourseId) &&
                    c.CourseStatus == CourseStatus.Published)
                .Select(c => new RecommendedCourseDto
                {
                    CourseId = c.CourseId,
                    Title = c.Title,
                    Description = c.Description,
                    Category = c.Category,
                    Price = c.Price,
                    Mode = c.Mode.ToString(),
                    ReasonForRecommendation = "Popular on EduConnect"
                })
                .Take(topN - recommendations.Count)
                .ToListAsync();

            recommendations.AddRange(fill);
        }

        return recommendations;
    }

    // DTO for deserializing Python service response
    private class PythonRecommendResponse
    {
        public string LearnerId { get; set; } = string.Empty;
        public int Count { get; set; }
        public List<PythonCourseItem> Recommendations { get; set; } = [];
    }

    private class PythonCourseItem
    {
        public string CourseId { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public double Price { get; set; }
        public string Mode { get; set; } = string.Empty;
        public double HybridScore { get; set; }
        public string Reason { get; set; } = string.Empty;
    }
}

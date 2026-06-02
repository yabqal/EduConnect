using EduConnect.Dtos;

namespace EduConnect.Services.Interfaces;

public interface IRecommendationService
{
    Task<IEnumerable<RecommendedCourseDto>> GetRecommendationsAsync(Guid learnerId, int topN = 5);
    Task TrackInteractionAsync(Guid learnerId, Guid? courseId, string? category, string interactionType);
}

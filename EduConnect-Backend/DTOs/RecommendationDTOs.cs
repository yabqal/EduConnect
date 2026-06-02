namespace EduConnect.Dtos;

public class TrackInteractionDto
{
    public Guid? CourseId { get; set; }
    public string? Category { get; set; }
    public string InteractionType { get; set; } = "View";
}

public class RecommendedCourseDto
{
    public Guid CourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public double Price { get; set; }
    public string Mode { get; set; } = string.Empty;
    public string ReasonForRecommendation { get; set; } = string.Empty;
}

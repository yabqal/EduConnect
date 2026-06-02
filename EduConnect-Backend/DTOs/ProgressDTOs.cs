using System.ComponentModel.DataAnnotations;

namespace EduConnect.Dtos;

public class MarkLessonCompleteDto
{
    [Required]
    public Guid LessonId { get; set; }
    [Required]
    public Guid CourseId { get; set; }
}

public class CourseProgressResponseDto
{
    public Guid CourseId { get; set; }
    public int TotalLessons { get; set; }
    public int CompletedLessons { get; set; }
    public double PercentageComplete { get; set; }
    public List<LessonProgressDto> Lessons { get; set; } = [];
    public List<AssessmentProgressDto> Assessments { get; set; } = [];
}

public class AssessmentProgressDto
{
    public Guid AssessmentId { get; set; }
    public string Title { get; set; } = string.Empty;
    public double? BestScore { get; set; }
    public bool Passed { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class LessonProgressDto
{
    public Guid LessonId { get; set; }
    public bool IsCompleted { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime LastAccessedAt { get; set; }
}

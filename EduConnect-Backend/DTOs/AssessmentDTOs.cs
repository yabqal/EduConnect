using System.ComponentModel.DataAnnotations;
using EduConnect.Enums;

namespace EduConnect.Dtos;

public class CreateAssessmentDto
{
    [Required]
    public Guid CourseId { get; set; }
    public Guid? LessonId { get; set; }
    [Required]
    public required string Title { get; set; }
    public string Description { get; set; } = string.Empty;
    public AssessmentType AssessmentType { get; set; } = AssessmentType.Quiz;
    public AssessmentStatus AssessmentStatus { get; set; } = AssessmentStatus.Draft;
    public bool AutoGrade { get; set; } = false;
    public double MaxScore { get; set; } = 100.0;
    public double PassingScore { get; set; } = 50.0;
    public bool IsScheduled { get; set; } = false;
    public bool HasDeadline { get; set; } = false;
    public DateTime? DueDate { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public int MaxAttempts { get; set; } = 3;
    public List<CreateQuestionDto> Questions { get; set; } = [];
}

public class UpdateAssessmentDto
{
    public string? Title { get; set; }
    public string? Description { get; set; }
    public AssessmentType? AssessmentType { get; set; }
    public AssessmentStatus? AssessmentStatus { get; set; }
    public bool? AutoGrade { get; set; }
    public double? MaxScore { get; set; }
    public double? PassingScore { get; set; }
    public bool? IsScheduled { get; set; }
    public bool? HasDeadline { get; set; }
    public DateTime? DueDate { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public int? MaxAttempts { get; set; }
    public List<CreateQuestionDto>? Questions { get; set; }
}

public class CreateSubmissionDto
{
    [Required]
    public Guid AssessmentId { get; set; }
    public string FileUrl { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public Microsoft.AspNetCore.Http.IFormFile? File { get; set; }
}

public class SubmitAssignmentDto
{
    [Required]
    public Guid AssessmentId { get; set; }

    public string Content { get; set; } = string.Empty;

    [Required]
    public IFormFile File { get; set; } = default!;
}

public class GradeSubmissionDto
{
    [Required]
    public double Score { get; set; }
    public string Feedback { get; set; } = string.Empty;
}

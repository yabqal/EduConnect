using System.ComponentModel.DataAnnotations;
using EduConnect.Enums;

namespace EduConnect.Dtos;

public class CreateQuestionDto
{
    [Required]
    public required string Text { get; set; }
    public QuestionType QuestionType { get; set; } = QuestionType.MultipleChoice;
    public List<string> Options { get; set; } = [];
    public string CorrectAnswer { get; set; } = string.Empty;
    public double Points { get; set; } = 1;
    public int OrderIndex { get; set; }
}

public class SubmitAssessmentDto
{
    [Required]
    public Guid AssessmentId { get; set; }
    public Dictionary<string, string> Answers { get; set; } = new();
    public string Content { get; set; } = string.Empty;
}

public class StartAssessmentResponseDto
{
    public Guid SubmissionId { get; set; }
    public DateTime StartedAt { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public int AttemptNumber { get; set; }
}

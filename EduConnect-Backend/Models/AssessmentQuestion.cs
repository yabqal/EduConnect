using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class AssessmentQuestion
{
    [Key]
    public Guid QuestionId { get; set; }

    [ForeignKey("Assessment")]
    public Guid AssessmentId { get; set; }

    public required string Text { get; set; }

    public QuestionType QuestionType { get; set; } = QuestionType.MultipleChoice;

    public string OptionsJson { get; set; } = "[]";

    public string CorrectAnswer { get; set; } = string.Empty;

    public double Points { get; set; } = 1;

    public int OrderIndex { get; set; }
}

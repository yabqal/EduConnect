using System.Text.Json;
using EduConnect.Data;
using System.ComponentModel.DataAnnotations;
using EduConnect.Dtos;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using EduConnect.Enums;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Services;

public class AssessmentService : IAssessmentService
{
    private readonly IAssessmentRepository _assessmentRepository;
    private readonly PgDbContext _context;
    private readonly INotificationService _notificationService;

    public AssessmentService(IAssessmentRepository assessmentRepository, PgDbContext context, INotificationService notificationService)
    {
        _assessmentRepository = assessmentRepository;
        _context = context;
        _notificationService = notificationService;
    }

    public async Task<IEnumerable<Assessment>> GetAllAssessmentsAsync()
        => await _assessmentRepository.GetAllAsync();

    public async Task<IEnumerable<Assessment>> GetAssessmentsByCourseAsync(Guid courseId)
        => await _assessmentRepository.GetByCourseIdAsync(courseId);

    public async Task<Assessment?> GetAssessmentByIdAsync(Guid id)
        => await _assessmentRepository.GetByIdAsync(id);

    public async Task<IEnumerable<AssessmentQuestion>> GetQuestionsAsync(Guid assessmentId)
        => await _context.AssessmentQuestions
            .Where(q => q.AssessmentId == assessmentId)
            .OrderBy(q => q.OrderIndex)
            .AsNoTracking()
            .ToListAsync();

    public async Task<Assessment> CreateAssessmentAsync(CreateAssessmentDto dto)
    {
        if (dto.AssessmentType == AssessmentType.Exam && dto.IsScheduled && !dto.DueDate.HasValue)
            throw new ValidationException("Scheduled exams require a due date.");

        // If the caller requested a general submission deadline (assignments or other types)
        if (dto.HasDeadline && !dto.DueDate.HasValue)
            throw new ValidationException("Assessments with a deadline require a due date.");

        if (dto.AssessmentType == AssessmentType.Exam && !dto.IsScheduled)
            dto = new CreateAssessmentDto
            {
                CourseId = dto.CourseId,
                LessonId = dto.LessonId,
                Title = dto.Title,
                Description = dto.Description,
                AssessmentType = dto.AssessmentType,
                AssessmentStatus = dto.AssessmentStatus,
                AutoGrade = dto.AutoGrade,
                MaxScore = dto.MaxScore,
                PassingScore = dto.PassingScore,
                IsScheduled = false,
                HasDeadline = false,
                DueDate = null,
                TimeLimitMinutes = dto.TimeLimitMinutes,
                MaxAttempts = dto.MaxAttempts,
                Questions = dto.Questions
            };

        var assessment = new Assessment
        {
            CourseId = dto.CourseId,
            LessonId = dto.LessonId,
            Title = dto.Title,
            Description = dto.Description,
            AssessmentType = dto.AssessmentType,
            AssessmentStatus = dto.AssessmentStatus,
            AutoGrade = dto.AutoGrade || dto.Questions.Count > 0,
            MaxScore = dto.MaxScore,
            PassingScore = dto.PassingScore,
            IsScheduled = dto.IsScheduled,
            HasDeadline = dto.HasDeadline,
            DueDate = dto.DueDate,
            TimeLimitMinutes = dto.TimeLimitMinutes,
            MaxAttempts = dto.MaxAttempts,
            UpdatedAt = DateTime.UtcNow
        };

        var created = await _assessmentRepository.CreateAsync(assessment);

        foreach (var q in dto.Questions)
        {
            _context.AssessmentQuestions.Add(new AssessmentQuestion
            {
                AssessmentId = created.AssessmentId,
                Text = q.Text,
                QuestionType = q.QuestionType,
                OptionsJson = JsonSerializer.Serialize(q.Options),
                CorrectAnswer = q.CorrectAnswer,
                Points = q.Points,
                OrderIndex = q.OrderIndex
            });
        }

        if (dto.Questions.Count > 0)
            await _context.SaveChangesAsync();

        // If this is an exam with a due date, notify enrolled learners
        if (dto.AssessmentType == Enums.AssessmentType.Exam && dto.IsScheduled && dto.DueDate.HasValue)
        {
            var learnerIds = await _context.Enrollments
                .Where(e => e.CourseId == dto.CourseId && e.EnrollmentStatus == EnrollmentStatus.Active)
                .Select(e => e.LearnerId)
                .ToListAsync();

            var course = await _context.Courses.AsNoTracking().FirstOrDefaultAsync(c => c.CourseId == dto.CourseId);
            var title = dto.Title ?? course?.Title ?? "An assessment";

            foreach (var learnerId in learnerIds)
            {
                await _notificationService.NotifyUserAsync(learnerId, "Exam Scheduled",
                    $"An exam \"{title}\" has been scheduled for {dto.DueDate:dddd, MMM dd yyyy} at {dto.DueDate:HH:mm} UTC.",
                    Enums.NotificationType.General);
            }
        }

        return created;
    }

    public async Task<Assessment> UpdateAssessmentAsync(Guid id, UpdateAssessmentDto dto)
    {
        var assessment = await _assessmentRepository.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Assessment not found.");

        if (dto.Title != null) assessment.Title = dto.Title;
        if (dto.Description != null) assessment.Description = dto.Description;
        if (dto.AssessmentType.HasValue) assessment.AssessmentType = dto.AssessmentType.Value;
        if (dto.AssessmentStatus.HasValue) assessment.AssessmentStatus = dto.AssessmentStatus.Value;
        if (dto.AutoGrade.HasValue) assessment.AutoGrade = dto.AutoGrade.Value;
        if (dto.MaxScore.HasValue) assessment.MaxScore = dto.MaxScore.Value;
        if (dto.PassingScore.HasValue) assessment.PassingScore = dto.PassingScore.Value;
        if (dto.IsScheduled.HasValue) assessment.IsScheduled = dto.IsScheduled.Value;
        if (dto.HasDeadline.HasValue) assessment.HasDeadline = dto.HasDeadline.Value;
        if (dto.DueDate.HasValue) assessment.DueDate = dto.DueDate.Value;
        if (dto.TimeLimitMinutes.HasValue) assessment.TimeLimitMinutes = dto.TimeLimitMinutes.Value;
        if (dto.MaxAttempts.HasValue) assessment.MaxAttempts = dto.MaxAttempts.Value;

        if (assessment.AssessmentType == AssessmentType.Exam && assessment.IsScheduled && !assessment.DueDate.HasValue)
            throw new ValidationException("Scheduled exams require a due date.");

        if (assessment.HasDeadline && !assessment.DueDate.HasValue)
            throw new ValidationException("Assessments with a deadline require a due date.");

        if (assessment.AssessmentType == AssessmentType.Exam && !assessment.IsScheduled)
            assessment.DueDate = null;

        if (!assessment.HasDeadline)
            assessment.DueDate = null;

        assessment.UpdatedAt = DateTime.UtcNow;

        if (dto.Questions != null)
        {
            var oldQuestions = await _context.AssessmentQuestions.Where(q => q.AssessmentId == id).ToListAsync();
            _context.AssessmentQuestions.RemoveRange(oldQuestions);

            foreach (var q in dto.Questions)
            {
                _context.AssessmentQuestions.Add(new AssessmentQuestion
                {
                    AssessmentId = id,
                    Text = q.Text,
                    QuestionType = q.QuestionType,
                    OptionsJson = JsonSerializer.Serialize(q.Options),
                    CorrectAnswer = q.CorrectAnswer,
                    Points = q.Points,
                    OrderIndex = q.OrderIndex
                });
            }
            await _context.SaveChangesAsync();
        }

        return await _assessmentRepository.UpdateAsync(assessment);
    }

    public async Task DeleteAssessmentAsync(Guid id)
    {
        var questions = await _context.AssessmentQuestions.Where(q => q.AssessmentId == id).ToListAsync();
        _context.AssessmentQuestions.RemoveRange(questions);
        await _context.SaveChangesAsync();
        await _assessmentRepository.DeleteAsync(id);
    }
}

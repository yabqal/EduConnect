using System.Text.Json;
using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using System.IO;

namespace EduConnect.Services;

public class SubmissionService : ISubmissionService
{
    private readonly ISubmissionRepository _submissionRepository;
    private readonly IAssessmentRepository _assessmentRepository;
    private readonly INotificationService _notificationService;
    private readonly IFileStorageService _fileStorageService;
    private readonly PgDbContext _context;

    public SubmissionService(
        ISubmissionRepository submissionRepository,
        IAssessmentRepository assessmentRepository,
        INotificationService notificationService,
        IFileStorageService fileStorageService,
        PgDbContext context)
    {
        _submissionRepository = submissionRepository;
        _assessmentRepository = assessmentRepository;
        _notificationService = notificationService;
        _fileStorageService = fileStorageService;
        _context = context;
    }

    public async Task<IEnumerable<Submission>> GetSubmissionsByAssessmentAsync(Guid assessmentId)
        => await _submissionRepository.GetByAssessmentIdAsync(assessmentId);

    public async Task<IEnumerable<Submission>> GetSubmissionsByLearnerAsync(Guid learnerId)
        => await _submissionRepository.GetByLearnerIdAsync(learnerId);

    public async Task<Submission?> GetSubmissionByIdAsync(Guid id)
        => await _submissionRepository.GetByIdAsync(id);

    public async Task<StartAssessmentResponseDto> StartAssessmentAsync(Guid learnerId, Guid assessmentId)
    {
        var assessment = await _assessmentRepository.GetByIdAsync(assessmentId)
            ?? throw new KeyNotFoundException("Assessment not found.");

        await EnsureLearnerIsEnrolledAsync(learnerId, assessment.CourseId);

        if (assessment.AssessmentStatus != AssessmentStatus.Published)
            throw new InvalidOperationException("Assessment is not available.");

        EnsureAssessmentWithinDeadline(assessment);

        var attemptCount = await _context.Submissions.CountAsync(s =>
            s.LearnerId == learnerId && s.AssessmentId == assessmentId);

        if (attemptCount >= assessment.MaxAttempts)
            throw new InvalidOperationException($"Maximum attempts ({assessment.MaxAttempts}) reached.");

        var submission = new Submission
        {
            AssessmentId = assessmentId,
            LearnerId = learnerId,
            SubmissionStatus = SubmissionStatus.InProgress,
            StartedAt = DateTime.UtcNow,
            AttemptNumber = attemptCount + 1,
            AnswersJson = "{}"
        };

        var created = await _submissionRepository.CreateAsync(submission);

        return new StartAssessmentResponseDto
        {
            SubmissionId = created.SubmissionId,
            StartedAt = created.StartedAt!.Value,
            TimeLimitMinutes = assessment.TimeLimitMinutes,
            AttemptNumber = created.AttemptNumber
        };
    }

    public async Task<Submission> SubmitAssessmentAsync(Guid learnerId, SubmitAssessmentDto dto)
    {
        var assessment = await _assessmentRepository.GetByIdAsync(dto.AssessmentId)
            ?? throw new KeyNotFoundException("Assessment not found.");

        await EnsureLearnerIsEnrolledAsync(learnerId, assessment.CourseId);

        EnsureAssessmentWithinDeadline(assessment);

        var submission = await _context.Submissions
            .Where(s => s.LearnerId == learnerId && s.AssessmentId == dto.AssessmentId && s.SubmissionStatus == SubmissionStatus.InProgress)
            .OrderByDescending(s => s.StartedAt)
            .FirstOrDefaultAsync();

        if (submission == null)
        {
            var attemptCount = await _context.Submissions.CountAsync(s =>
                s.LearnerId == learnerId && s.AssessmentId == dto.AssessmentId);
            if (attemptCount >= assessment.MaxAttempts)
                throw new InvalidOperationException("Maximum attempts reached.");

            submission = new Submission
            {
                AssessmentId = dto.AssessmentId,
                LearnerId = learnerId,
                StartedAt = DateTime.UtcNow,
                AttemptNumber = attemptCount + 1
            };
            submission = await _submissionRepository.CreateAsync(submission);
        }

        if (assessment.TimeLimitMinutes.HasValue && submission.StartedAt.HasValue)
        {
            var deadline = submission.StartedAt.Value.AddMinutes(assessment.TimeLimitMinutes.Value);
            if (DateTime.UtcNow > deadline)
                throw new InvalidOperationException("Assessment time limit exceeded.");
        }

        submission.AnswersJson = JsonSerializer.Serialize(dto.Answers);
        submission.Content = dto.Content;
        submission.SubmittedAt = DateTime.UtcNow;

        if (assessment.AutoGrade)
        {
            var score = await AutoGradeAsync(assessment.AssessmentId, dto.Answers, assessment.MaxScore);
            submission.Score = score;
            submission.SubmissionStatus = SubmissionStatus.Graded;
            submission.GradedAt = DateTime.UtcNow;
            await _notificationService.NotifyAssessmentGradedAsync(learnerId, assessment.Title, score);
        }
        else
        {
            submission.SubmissionStatus = SubmissionStatus.Submitted;
        }

        return await _submissionRepository.UpdateAsync(submission);
    }

    public async Task<Submission> SubmitAssignmentAsync(Guid learnerId, SubmitAssignmentDto dto)
    {
        var assessment = await _assessmentRepository.GetByIdAsync(dto.AssessmentId)
            ?? throw new KeyNotFoundException("Assessment not found.");

        if (assessment.AssessmentType != AssessmentType.Assignment)
            throw new InvalidOperationException("This submission is only allowed for assignment assessments.");

        await EnsureLearnerIsEnrolledAsync(learnerId, assessment.CourseId);

        EnsureAssessmentWithinDeadline(assessment);

        if (dto.File == null || dto.File.Length == 0)
            throw new InvalidOperationException("Please upload a PDF file.");

        var extension = Path.GetExtension(dto.File.FileName).ToLowerInvariant();
        if (extension != ".pdf" || !string.Equals(dto.File.ContentType, "application/pdf", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Only PDF files are allowed.");

        var saved = await _fileStorageService.SaveFileAsync(dto.File, "assignment-submissions");

        var attemptCount = await _context.Submissions.CountAsync(s =>
            s.LearnerId == learnerId && s.AssessmentId == dto.AssessmentId);

        var submission = new Submission
        {
            AssessmentId = dto.AssessmentId,
            LearnerId = learnerId,
            FileUrl = saved.contentUrl,
            Content = dto.Content,
            SubmissionStatus = SubmissionStatus.Submitted,
            SubmittedAt = DateTime.UtcNow,
            StartedAt = DateTime.UtcNow,
            AttemptNumber = attemptCount + 1,
        };

        return await _submissionRepository.CreateAsync(submission);
    }

    public async Task<Submission> CreateSubmissionAsync(Guid learnerId, CreateSubmissionDto dto)
    {
        var assessment = await _assessmentRepository.GetByIdAsync(dto.AssessmentId)
            ?? throw new KeyNotFoundException("Assessment not found.");

        await EnsureLearnerIsEnrolledAsync(learnerId, assessment.CourseId);

        var submission = new Submission
        {
            AssessmentId = dto.AssessmentId,
            LearnerId = learnerId,
            FileUrl = dto.FileUrl,
            Content = dto.Content,
            SubmissionStatus = SubmissionStatus.Submitted,
            SubmittedAt = DateTime.UtcNow,
            StartedAt = DateTime.UtcNow,
            AttemptNumber = await _context.Submissions.CountAsync(s => s.LearnerId == learnerId && s.AssessmentId == dto.AssessmentId) + 1
        };

        return await _submissionRepository.CreateAsync(submission);
    }

    public async Task<Submission> GradeSubmissionAsync(Guid id, GradeSubmissionDto dto)
    {
        var submission = await _submissionRepository.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Submission not found.");

        submission.Score = dto.Score;
        submission.Feedback = dto.Feedback;
        submission.SubmissionStatus = SubmissionStatus.Graded;
        submission.GradedAt = DateTime.UtcNow;

        var updated = await _submissionRepository.UpdateAsync(submission);

        var assessment = await _assessmentRepository.GetByIdAsync(submission.AssessmentId);
        await _notificationService.NotifyAssessmentGradedAsync(
            submission.LearnerId, assessment?.Title ?? "assessment", dto.Score);

        return updated;
    }

    private async Task<double> AutoGradeAsync(Guid assessmentId, Dictionary<string, string> answers, double maxScore)
    {
        var questions = await _context.AssessmentQuestions
            .Where(q => q.AssessmentId == assessmentId)
            .ToListAsync();

        if (questions.Count == 0)
            return 0;

        double earned = 0;
        double totalPoints = questions.Sum(q => q.Points);

        foreach (var q in questions)
        {
            var key = q.QuestionId.ToString();
            if (!answers.TryGetValue(key, out var answer))
                continue;

            if (string.Equals(answer.Trim(), q.CorrectAnswer.Trim(), StringComparison.OrdinalIgnoreCase))
                earned += q.Points;
        }

        return totalPoints == 0 ? 0 : Math.Round(earned / totalPoints * maxScore, 2);
    }

    private static void EnsureAssessmentWithinDeadline(Assessment assessment)
    {
        if (!assessment.HasDeadline || !assessment.DueDate.HasValue)
            return;

        if (DateTime.UtcNow > assessment.DueDate.Value)
            throw new InvalidOperationException("Assignment deadline has passed.");
    }

    private async Task EnsureLearnerIsEnrolledAsync(Guid learnerId, Guid courseId)
    {
        var isEnrolled = await _context.Enrollments.AsNoTracking().AnyAsync(e =>
            e.LearnerId == learnerId &&
            e.CourseId == courseId &&
            (e.EnrollmentStatus == EnrollmentStatus.Active ||
             e.EnrollmentStatus == EnrollmentStatus.InProgress ||
             e.EnrollmentStatus == EnrollmentStatus.Completed));

        if (!isEnrolled)
            throw new InvalidOperationException("You must enroll in this course before accessing assessments.");
    }
}

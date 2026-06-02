using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Services;

public class ProgressService : IProgressService
{
    private readonly IProgressRepository _progressRepository;
    private readonly PgDbContext _context;

    public ProgressService(IProgressRepository progressRepository, PgDbContext context)
    {
        _progressRepository = progressRepository;
        _context = context;
    }

    public async Task<CourseProgressResponseDto> GetCourseProgressAsync(Guid learnerId, Guid courseId)
    {
        var totalLessons = await _context.Lessons
            .Where(l => _context.Modules
                .Where(m => m.CourseId == courseId)
                .Select(m => m.ModuleId)
                .Contains(l.ModuleId))
            .CountAsync();

        var progressRecords = await _progressRepository.GetByLearnerAndCourseAsync(learnerId, courseId);
        var completedLessons = progressRecords.Count(p => p.IsCompleted);

        var assessments = await _context.Assessments
            .Where(a => a.CourseId == courseId && a.AssessmentStatus == AssessmentStatus.Published)
            .AsNoTracking()
            .ToListAsync();

        var submissions = await _context.Submissions
            .Where(s => s.LearnerId == learnerId && assessments.Select(a => a.AssessmentId).Contains(s.AssessmentId))
            .AsNoTracking()
            .ToListAsync();

        var assessmentProgress = assessments.Select(a =>
        {
            var learnerSubs = submissions.Where(s => s.AssessmentId == a.AssessmentId).ToList();
            var best = learnerSubs.Where(s => s.Score.HasValue).Select(s => s.Score!.Value).DefaultIfEmpty().Max();
            var passed = learnerSubs.Any(s => s.Score >= a.PassingScore);
            var status = learnerSubs.Count == 0 ? "NotStarted"
                : learnerSubs.Any(s => s.SubmissionStatus == SubmissionStatus.Graded) ? "Graded"
                : "Submitted";

            return new AssessmentProgressDto
            {
                AssessmentId = a.AssessmentId,
                Title = a.Title,
                BestScore = learnerSubs.Count > 0 ? best : null,
                Passed = passed,
                Status = status
            };
        }).ToList();

        return new CourseProgressResponseDto
        {
            CourseId = courseId,
            TotalLessons = totalLessons,
            CompletedLessons = completedLessons,
            PercentageComplete = totalLessons == 0 ? 0 : Math.Round((double)completedLessons / totalLessons * 100, 2),
            Lessons = progressRecords.Select(p => new LessonProgressDto
            {
                LessonId = p.LessonId,
                IsCompleted = p.IsCompleted,
                CompletedAt = p.CompletedAt,
                LastAccessedAt = p.LastAccessedAt
            }).ToList(),
            Assessments = assessmentProgress
        };
    }

    public async Task MarkLessonCompleteAsync(Guid learnerId, MarkLessonCompleteDto dto)
    {
        var existing = await _progressRepository.GetByLearnerAndLessonAsync(learnerId, dto.LessonId);

        if (existing == null)
        {
            var newRecord = new LessonProgress
            {
                LearnerId = learnerId,
                LessonId = dto.LessonId,
                CourseId = dto.CourseId,
                IsCompleted = true,
                CompletedAt = DateTime.UtcNow,
                LastAccessedAt = DateTime.UtcNow
            };
            await _progressRepository.CreateAsync(newRecord);
        }
        else
        {
            existing.LastAccessedAt = DateTime.UtcNow;
            if (!existing.IsCompleted)
            {
                existing.IsCompleted = true;
                existing.CompletedAt = DateTime.UtcNow;
            }
            await _progressRepository.UpdateAsync(existing);
        }
    }
}

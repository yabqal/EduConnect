using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Enums;
using EduConnect.Models;
using EduConnect.Repositories.Interfaces;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Services;

public class EnrollmentService : IEnrollmentService
{
    private readonly IEnrollmentRepository _enrollmentRepository;
    private readonly ICourseRepository _courseRepository;
    private readonly INotificationService _notificationService;
    private readonly PgDbContext _context;

    public EnrollmentService(
        IEnrollmentRepository enrollmentRepository,
        ICourseRepository courseRepository,
        INotificationService notificationService,
        PgDbContext context)
    {
        _enrollmentRepository = enrollmentRepository;
        _courseRepository = courseRepository;
        _notificationService = notificationService;
        _context = context;
    }

    public async Task<EnrollResultDto> EnrollAsync(Guid learnerId, Guid courseId)
    {
        var course = await _courseRepository.GetCourseByIdAsync(courseId);
        if (course == null)
            throw new KeyNotFoundException("Course not found.");

        if (course.CourseStatus != CourseStatus.Published)
            throw new InvalidOperationException("Course is not published.");

        await EnsurePrerequisitesMetAsync(learnerId, course);

        var existing = await _enrollmentRepository.GetByLearnerAndCourseAsync(learnerId, courseId);
        if (existing != null && existing.EnrollmentStatus is EnrollmentStatus.Active
            or EnrollmentStatus.InProgress or EnrollmentStatus.Completed)
            throw new InvalidOperationException("Already enrolled in this course.");

        if (course.Price > 0)
        {
            return new EnrollResultDto
            {
                RequiresPayment = true,
                Message = "This course requires payment. Call POST /api/payments/initiate first."
            };
        }

        var enrollment = existing ?? new Enrollment
        {
            LearnerId = learnerId,
            CourseId = courseId,
            EnrollmentStatus = EnrollmentStatus.Active,
            EnrolledAt = DateTime.UtcNow
        };

        if (existing == null)
            enrollment = await _enrollmentRepository.AddAsync(enrollment);
        else
        {
            enrollment.EnrollmentStatus = EnrollmentStatus.Active;
            await _enrollmentRepository.UpdateAsync(enrollment);
        }

        await _notificationService.NotifyEnrollmentAsync(learnerId, course.Title);

        return new EnrollResultDto
        {
            RequiresPayment = false,
            EnrollmentId = enrollment.EnrollmentId,
            Message = "Enrolled successfully."
        };
    }

    public async Task EnsureLearnerEnrolledAsync(Guid learnerId, Guid courseId)
    {
        var enrollment = await _enrollmentRepository.GetByLearnerAndCourseAsync(learnerId, courseId);
        if (enrollment == null || enrollment.EnrollmentStatus is not (EnrollmentStatus.Active or EnrollmentStatus.InProgress or EnrollmentStatus.Completed))
            throw new UnauthorizedAccessException("You must be enrolled in this course to access its content.");
    }

    public async Task<IEnumerable<EnrollmentResponseDto>> GetAllAsync(DateTime? startDate = null, DateTime? endDate = null)
    {
        var query = _context.Enrollments.AsNoTracking();
        if (startDate.HasValue) query = query.Where(e => e.EnrolledAt >= startDate.Value);
        if (endDate.HasValue) query = query.Where(e => e.EnrolledAt <= endDate.Value);

        return await query
            .Join(_context.Users, e => e.LearnerId, u => u.Id, (e, u) => new { e, u })
            .Join(_context.Courses, x => x.e.CourseId, c => c.CourseId, (x, c) => new EnrollmentResponseDto
            {
                EnrollmentId = x.e.EnrollmentId,
                LearnerId = x.e.LearnerId,
                LearnerName = x.u.FullName,
                CourseId = x.e.CourseId,
                CourseTitle = c.Title,
                Status = x.e.EnrollmentStatus,
                EnrolledAt = x.e.EnrolledAt
            })
            .ToListAsync();
    }

    public async Task<IEnumerable<EnrollmentResponseDto>> GetByLearnerAsync(Guid learnerId)
    {
        return await _context.Enrollments.AsNoTracking()
            .Where(e => e.LearnerId == learnerId)
            .Join(_context.Users, e => e.LearnerId, u => u.Id, (e, u) => new { e, u })
            .Join(_context.Courses, x => x.e.CourseId, c => c.CourseId, (x, c) => new EnrollmentResponseDto
            {
                EnrollmentId = x.e.EnrollmentId,
                LearnerId = x.e.LearnerId,
                LearnerName = x.u.FullName,
                CourseId = x.e.CourseId,
                CourseTitle = c.Title,
                Status = x.e.EnrollmentStatus,
                EnrolledAt = x.e.EnrolledAt
            })
            .ToListAsync();
    }

    public async Task<IEnumerable<EnrollmentResponseDto>> GetByCourseAsync(Guid courseId)
    {
        return await _context.Enrollments.AsNoTracking()
            .Where(e => e.CourseId == courseId)
            .Join(_context.Users, e => e.LearnerId, u => u.Id, (e, u) => new { e, u })
            .Join(_context.Courses, x => x.e.CourseId, c => c.CourseId, (x, c) => new EnrollmentResponseDto
            {
                EnrollmentId = x.e.EnrollmentId,
                LearnerId = x.e.LearnerId,
                LearnerName = x.u.FullName,
                CourseId = x.e.CourseId,
                CourseTitle = c.Title,
                Status = x.e.EnrollmentStatus,
                EnrolledAt = x.e.EnrolledAt
            })
            .ToListAsync();
    }

    public async Task UpdateStatusAsync(Guid enrollmentId, EnrollmentStatus status)
    {
        var enrollment = await _enrollmentRepository.GetByIdAsync(enrollmentId);
        if (enrollment == null) throw new KeyNotFoundException("Enrollment not found.");
        enrollment.EnrollmentStatus = status;
        await _enrollmentRepository.UpdateAsync(enrollment);
    }

    public async Task UnenrollAsync(Guid learnerId, Guid courseId)
    {
        var enrollment = await _enrollmentRepository.GetByLearnerAndCourseAsync(learnerId, courseId);
        if (enrollment == null) throw new KeyNotFoundException("Enrollment not found.");
        enrollment.EnrollmentStatus = EnrollmentStatus.Dropped;
        await _enrollmentRepository.UpdateAsync(enrollment);
    }

    private async Task EnsurePrerequisitesMetAsync(Guid learnerId, Course course)
    {
        if (!course.PrerequisiteCourseId.HasValue)
            return;

        var prereqEnrollment = await _enrollmentRepository.GetByLearnerAndCourseAsync(
            learnerId, course.PrerequisiteCourseId.Value);

        if (prereqEnrollment == null
            || prereqEnrollment.EnrollmentStatus is not (EnrollmentStatus.Active or EnrollmentStatus.Completed or EnrollmentStatus.InProgress))
        {
            var prereq = await _courseRepository.GetCourseByIdAsync(course.PrerequisiteCourseId.Value);
            throw new InvalidOperationException(
                $"Complete prerequisite course \"{prereq?.Title ?? "required course"}\" before enrolling.");
        }
    }
}

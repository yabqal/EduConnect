using EduConnect.Models;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Data;

public class PgDbContext : DbContext
{
    public PgDbContext(DbContextOptions<PgDbContext> options) : base(options){}

    public DbSet<User> Users { get; set; }
    public DbSet<Course> Courses { get; set; }
    public DbSet<Module> Modules { get; set; }
    public DbSet<Lesson> Lessons { get; set; }
    public DbSet<Material> Materials { get; set; }
    public DbSet<Category> Categories { get; set; }
    public DbSet<Enrollment> Enrollments { get; set; }
    public DbSet<CourseSession> CourseSessions { get; set; }
    public DbSet<Assessment> Assessments { get; set; }
    public DbSet<Submission> Submissions { get; set; }
    public DbSet<Certificate> Certificates { get; set; }
    public DbSet<InstitutionProfile> InstitutionProfiles { get; set; }
    public DbSet<InstitutionDocument> InstitutionDocuments { get; set; }
    public DbSet<LessonProgress> LessonProgresses { get; set; }
    public DbSet<Notification> Notifications { get; set; }
    public DbSet<VerificationCode> VerificationCodes { get; set; }
    public DbSet<CourseInstructor> CourseInstructors { get; set; }
    public DbSet<PasswordResetToken> PasswordResetTokens { get; set; }
    public DbSet<Payment> Payments { get; set; }
    public DbSet<AssessmentQuestion> AssessmentQuestions { get; set; }
    public DbSet<LearnerInteraction> LearnerInteractions { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        // UUID Building
        
        builder.Entity<User>()
            .Property(u => u.Id)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Course>()
            .Property(c => c.CourseId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Module>()
            .Property(m => m.ModuleId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Lesson>()
            .Property(l => l.LessonId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Material>()
            .Property(m => m.MaterialId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Category>()
            .Property(c => c.CategoryId)
            .HasDefaultValueSql("gen_random_uuid()");
        
        builder.Entity<Enrollment>()
            .Property(e => e.EnrollmentId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<CourseSession>()
            .Property(cs => cs.CourseSessionId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Assessment>()
            .Property(a => a.AssessmentId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Submission>()
            .Property(s => s.SubmissionId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Certificate>()
            .Property(c => c.CertificateId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<InstitutionProfile>()
            .Property(p => p.ProfileId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<InstitutionDocument>()
            .Property(d => d.DocumentId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<LessonProgress>()
            .Property(p => p.ProgressId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Notification>()
            .Property(n => n.NotificationId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<VerificationCode>()
            .Property(v => v.VerificationCodeId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<PasswordResetToken>()
            .Property(t => t.TokenId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<PasswordResetToken>()
            .HasIndex(t => new { t.UserId, t.TokenHash });

        builder.Entity<CourseInstructor>()
            .HasKey(ci => new { ci.CourseId, ci.InstructorId });

        builder.Entity<CourseInstructor>()
            .HasOne<Course>()
            .WithMany()
            .HasForeignKey(ci => ci.CourseId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Entity<CourseInstructor>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(ci => ci.InstructorId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Entity<Category>()
            .HasIndex(c => c.Name)
            .IsUnique();

        builder.Entity<InstitutionDocument>()
            .HasIndex(d => new { d.ProfileId, d.FileHash });

        builder.Entity<InstitutionDocument>()
            .HasIndex(d => new { d.ProfileId, d.IsActive });

        // Global query filters for soft-delete / active-record behavior
        builder.Entity<Course>()
            .HasQueryFilter(c => c.DeletedAt == null && c.CourseStatus != Enums.CourseStatus.Deleted);

        builder.Entity<Material>()
            .HasQueryFilter(m => m.MaterialStatus != Enums.MaterialStatus.Deleted);

        builder.Entity<InstitutionDocument>()
            .HasQueryFilter(d => d.IsActive && !d.IsDeleted);

        // change user enums to postgres context

        builder.Entity<User>()
            .Property(u => u.Role)
            .HasConversion<string>();

        builder.Entity<User>()
            .Property(u => u.Verified)
            .HasConversion<string>();

        builder.Entity<User>()
            .HasOne<InstitutionProfile>()
            .WithMany()
            .HasForeignKey(u => u.InstitutionProfileId)
            .OnDelete(DeleteBehavior.SetNull);

        // change course enums

        builder.Entity<Course>()
            .Property(c => c.Mode)
            .HasConversion<string>();
        
        builder.Entity<Course>()
            .Property(c => c.CourseStatus)
            .HasConversion<string>();

        builder.Entity<Course>()
            .HasOne<Course>()
            .WithMany()
            .HasForeignKey(c => c.PrerequisiteCourseId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.Entity<Payment>()
            .Property(p => p.PaymentId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<Payment>()
            .Property(p => p.Status)
            .HasConversion<string>();

        builder.Entity<Payment>()
            .HasIndex(p => p.TransactionReference)
            .IsUnique();

        builder.Entity<AssessmentQuestion>()
            .Property(q => q.QuestionId)
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Entity<AssessmentQuestion>()
            .Property(q => q.QuestionType)
            .HasConversion<string>();

        builder.Entity<LearnerInteraction>()
            .Property(i => i.InteractionId)
            .HasDefaultValueSql("gen_random_uuid()");

        // change module enums

        builder.Entity<Module>()
            .Property(m => m.ModuleStatus)
            .HasConversion<string>();
        
        // change lesson enums

        builder.Entity<Lesson>()
            .Property(l => l.LessonStatus)
            .HasConversion<string>();

        // change material enums

        builder.Entity<Material>()
            .Property(m => m.MaterialType)
            .HasConversion<string>();

        builder.Entity<Material>()
            .Property(m => m.MaterialStatus)
            .HasConversion<string>();

        // change course session enums

        builder.Entity<CourseSession>()
            .Property(cs => cs.SessionStatus)
            .HasConversion<string>();

        // change assessment enums

        builder.Entity<Assessment>()
            .Property(a => a.AssessmentType)
            .HasConversion<string>();

        builder.Entity<Assessment>()
            .Property(a => a.AssessmentStatus)
            .HasConversion<string>();

        // change submission enums

        builder.Entity<Submission>()
            .Property(s => s.SubmissionStatus)
            .HasConversion<string>();

        // change institution profile enums

        builder.Entity<InstitutionProfile>()
            .Property(p => p.Status)
            .HasConversion<string>();

        // change notification enums
        builder.Entity<Notification>()
            .Property(n => n.Type)
            .HasConversion<string>();

        // prevent duplicate enrollments
        builder.Entity<Enrollment>()
            .HasIndex(e => new { e.LearnerId, e.CourseId })
            .IsUnique();

        // prevent duplicate progress records per learner+lesson
        builder.Entity<LessonProgress>()
            .HasIndex(p => new { p.LearnerId, p.LessonId })
            .IsUnique();

        builder.Entity<VerificationCode>()
            .HasIndex(v => new { v.UserId, v.Code })
            .IsUnique();

        builder.Entity<CourseInstructor>()
            .HasIndex(ci => new { ci.CourseId, ci.InstructorId })
            .IsUnique();
    }
}
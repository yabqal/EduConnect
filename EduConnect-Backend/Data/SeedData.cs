using Bogus;
using BCrypt.Net;
using EduConnect.Data;
using EduConnect.Enums;
using EduConnect.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace EduConnect.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(PgDbContext ctx)
    {
        if (await ctx.Users.AnyAsync())
        {
            await EnsureThumbnailDemoCoursesAsync(ctx);
            return;
        }

        Randomizer.Seed = new Random(20260530);

        var now = DateTime.UtcNow;
        var faker = new Faker("en");

        var categories = new[]
        {
            "Programming",
            "Business",
            "Design",
            "Data Science",
            "Marketing",
            "Finance"
        }
        .Select(name => new Category
        {
            Name = name,
            IsActive = true,
            CreatedAt = now.AddDays(-faker.Random.Int(30, 180)),
            UpdatedAt = now.AddDays(-faker.Random.Int(1, 29))
        })
        .ToArray();

        ctx.Categories.AddRange(categories);
        await ctx.SaveChangesAsync();

        var institutionCreatedAt = now.AddDays(-faker.Random.Int(60, 240));
        var institutionName = faker.Company.CompanyName();

        var institution = new User
        {
            FullName = institutionName,
            Email = GenerateUniqueEmail(faker),
            PhoneNumber = faker.Phone.PhoneNumber(),
            PasswordHash = HashPassword("Institution123!"),
            Role = UserRole.Institution,
            Verified = InstitutionStatus.Verified,
            VerifiedBy = "system",
            IsEmailVerified = true,
            EmailVerifiedAt = institutionCreatedAt.AddDays(1),
            IsActive = true,
            CreatedAt = institutionCreatedAt,
            UpdatedAt = institutionCreatedAt.AddDays(2)
        };

        ctx.Users.Add(institution);
        await ctx.SaveChangesAsync();

        var institutionProfile = new InstitutionProfile
        {
            UserId = institution.Id,
            OrganizationName = institutionName,
            Description = faker.Company.CatchPhrase(),
            DocumentUrl = faker.Internet.Url(),
            Status = InstitutionStatus.Verified,
            SubmittedAt = institutionCreatedAt.AddDays(1),
            ReviewedAt = institutionCreatedAt.AddDays(3),
            ReviewedBy = "system"
        };

        ctx.InstitutionProfiles.Add(institutionProfile);
        await ctx.SaveChangesAsync();

        institution.InstitutionProfileId = institutionProfile.ProfileId;
        await ctx.SaveChangesAsync();

        var instructors = Enumerable.Range(1, 3)
            .Select(_ => CreateUser(
                faker,
                role: UserRole.Instructor,
                createdAt: now.AddDays(-faker.Random.Int(30, 120)),
                password: "Instructor123!",
                institutionProfileId: institutionProfile.ProfileId,
                verified: InstitutionStatus.Verified,
                verifiedBy: "system",
                fullName: faker.Name.FullName(),
                email: GenerateUniqueEmail(faker),
                phoneNumber: faker.Phone.PhoneNumber(),
                isEmailVerified: true,
                emailVerifiedAt: now.AddDays(-faker.Random.Int(1, 5))))
            .ToList();

        ctx.Users.AddRange(instructors);
        await ctx.SaveChangesAsync();

        var learners = Enumerable.Range(1, 8)
            .Select(_ => CreateUser(
                faker,
                role: UserRole.Learner,
                createdAt: now.AddDays(-faker.Random.Int(5, 90)),
                password: "Learner123!",
                verified: InstitutionStatus.Pending,
                fullName: faker.Name.FullName(),
                email: GenerateUniqueEmail(faker),
                phoneNumber: faker.Phone.PhoneNumber(),
                isEmailVerified: true,
                emailVerifiedAt: now.AddDays(-faker.Random.Int(1, 5))))
            .ToList();

        ctx.Users.AddRange(learners);
        await ctx.SaveChangesAsync();

        var courseTopics = new[]
        {
            "ASP.NET Core",
            "UI/UX Design",
            "Data Analytics",
            "Digital Marketing"
        };

        var levels = new[] { "Beginner", "Intermediate", "Advanced" };
        var modes = new[] { Mode.SelfPaced, Mode.InstructorLed };

        // Ensure there is always at least one local thumbnail file for seed courses.
        var thumbnailFolder = Path.Combine(Directory.GetCurrentDirectory(), "Storage", "course-thumbnails");
        Directory.CreateDirectory(thumbnailFolder);
        var seededThumbnailFileName = "seed-course-thumb.png";
        var seededThumbnailPath = Path.Combine(thumbnailFolder, seededThumbnailFileName);

        if (!File.Exists(seededThumbnailPath))
        {
            // 1x1 PNG pixel
            var pngBytes = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO2QK5QAAAAASUVORK5CYII=");
            await File.WriteAllBytesAsync(seededThumbnailPath, pngBytes);
        }

        var seededThumbnailUrl = $"/course-thumbnails/{seededThumbnailFileName}";

        var courses = courseTopics
            .Select(topic => new Course
            {
                Title = $"{faker.Hacker.Adjective()} {topic} Masterclass",
                Description = faker.Lorem.Paragraph(),
                Category = faker.PickRandom(categories).Name,
                Mode = faker.PickRandom(modes),
                Price = Math.Round(faker.Random.Double(49, 499), 2),
                CourseStatus = CourseStatus.Published,
                Level = faker.PickRandom(levels),
                InstitutionId = institutionProfile.ProfileId,
                OwnerUserId = faker.PickRandom(instructors).Id,
                CreatedAt = now.AddDays(-faker.Random.Int(10, 80)),
                UpdatedAt = now.AddDays(-faker.Random.Int(0, 9))
            })
            .ToList();

        // Add deterministic samples for mobile verification:
        // one course with thumbnail and one without thumbnail.
        courses.Add(new Course
        {
            Title = "Mobile Thumbnail Demo Course",
            Description = "Seeded course that includes a thumbnail image for mobile verification.",
            Category = "Programming",
            Mode = Mode.SelfPaced,
            Price = 0,
            CourseStatus = CourseStatus.Published,
            Level = "Beginner",
            ThumbnailUrl = seededThumbnailUrl,
            InstitutionId = institutionProfile.ProfileId,
            OwnerUserId = instructors[0].Id,
            CreatedAt = now.AddDays(-2),
            UpdatedAt = now.AddDays(-1)
        });

        courses.Add(new Course
        {
            Title = "Mobile Placeholder Demo Course",
            Description = "Seeded course without thumbnail so mobile shows the placeholder icon.",
            Category = "Design",
            Mode = Mode.SelfPaced,
            Price = 0,
            CourseStatus = CourseStatus.Published,
            Level = "Beginner",
            ThumbnailUrl = null,
            InstitutionId = institutionProfile.ProfileId,
            OwnerUserId = instructors[1].Id,
            CreatedAt = now.AddDays(-2),
            UpdatedAt = now.AddDays(-1)
        });

        ctx.Courses.AddRange(courses);
        await ctx.SaveChangesAsync();

        var courseInstructorLinks = courses.Select(course => new CourseInstructor
        {
            CourseId = course.CourseId,
            InstructorId = course.OwnerUserId ?? instructors[0].Id,
            Role = "Instructor",
            CreatedAt = now.AddDays(-faker.Random.Int(1, 20))
        }).ToList();

        ctx.CourseInstructors.AddRange(courseInstructorLinks);
        await ctx.SaveChangesAsync();

        var lessonsByCourse = new Dictionary<Guid, List<Lesson>>();

        foreach (var course in courses)
        {
            var modules = Enumerable.Range(1, 2)
                .Select(moduleIndex => new Module
                {
                    CourseId = course.CourseId,
                    Title = $"{faker.Commerce.ProductAdjective()} Module {moduleIndex}",
                    Description = faker.Lorem.Sentence(),
                    OrderIndex = moduleIndex,
                    ModuleStatus = ModuleStatus.Published,
                    CreatedAt = now.AddDays(-faker.Random.Int(1, 40)),
                    UpdatedAt = now.AddDays(-faker.Random.Int(0, 5))
                })
                .ToList();

            ctx.Modules.AddRange(modules);
            await ctx.SaveChangesAsync();

            var lessons = new List<Lesson>();

            foreach (var module in modules)
            {
                for (var lessonIndex = 1; lessonIndex <= 3; lessonIndex++)
                {
                    lessons.Add(new Lesson
                    {
                        ModuleId = module.ModuleId,
                        Title = faker.Lorem.Sentence(4),
                        Summary = faker.Lorem.Paragraph(),
                        OrderIndex = lessonIndex,
                        LessonStatus = LessonStatus.Published,
                        CreatedAt = now.AddDays(-faker.Random.Int(1, 30)),
                        UpdatedAt = now.AddDays(-faker.Random.Int(0, 5))
                    });
                }
            }

            ctx.Lessons.AddRange(lessons);
            await ctx.SaveChangesAsync();

            lessonsByCourse[course.CourseId] = lessons;

            var materials = lessons.Select((lesson, lessonIndex) => new Material
            {
                LessonId = lesson.LessonId,
                Description = faker.Lorem.Sentence(),
                MaterialType = lessonIndex % 2 == 0 ? MaterialType.File : MaterialType.Video,
                TextContent = lessonIndex % 2 == 0 ? string.Empty : faker.Lorem.Paragraph(),
                ContentUrl = faker.Internet.Url(),
                FileName = $"{faker.Hacker.Noun().ToLowerInvariant()}-{lessonIndex + 1}.pdf",
                FileSize = faker.Random.Long(50_000, 5_000_000),
                MimeType = lessonIndex % 2 == 0 ? "application/pdf" : "video/mp4",
                FileHash = Guid.NewGuid().ToString("N"),
                OrderIndex = lessonIndex + 1,
                MaterialStatus = MaterialStatus.Published,
                CreatedAt = now.AddDays(-faker.Random.Int(1, 20)),
                UpdatedAt = now.AddDays(-faker.Random.Int(0, 3))
            }).ToList();

            ctx.Materials.AddRange(materials);
            await ctx.SaveChangesAsync();

            var assessment = new Assessment
            {
                CourseId = course.CourseId,
                LessonId = lessons.First().LessonId,
                Title = $"{ExtractTopic(course.Title)} Checkpoint",
                Description = faker.Lorem.Sentence(),
                AssessmentType = AssessmentType.Quiz,
                AssessmentStatus = AssessmentStatus.Published,
                AutoGrade = true,
                MaxScore = 100,
                PassingScore = 70,
                TimeLimitMinutes = faker.Random.Int(15, 45),
                MaxAttempts = 3,
                IsScheduled = false,
                HasDeadline = false,
                CreatedAt = now.AddDays(-faker.Random.Int(1, 15)),
                UpdatedAt = now.AddDays(-faker.Random.Int(0, 3))
            };

            ctx.Assessments.Add(assessment);
            await ctx.SaveChangesAsync();

            var options = new[]
            {
                faker.Lorem.Word(),
                faker.Lorem.Word(),
                faker.Lorem.Word(),
                faker.Lorem.Word()
            };

            var questions = Enumerable.Range(1, 3)
                .Select(questionIndex => new AssessmentQuestion
                {
                    AssessmentId = assessment.AssessmentId,
                    Text = faker.Lorem.Sentence(6),
                    QuestionType = questionIndex == 1 ? QuestionType.MultipleChoice : QuestionType.ShortAnswer,
                    OptionsJson = questionIndex == 1 ? JsonSerializer.Serialize(options) : "[]",
                    CorrectAnswer = questionIndex == 1 ? options[0] : faker.Lorem.Sentence(2),
                    Points = questionIndex == 1 ? 10 : 5,
                    OrderIndex = questionIndex
                })
                .ToList();

            ctx.AssessmentQuestions.AddRange(questions);
            await ctx.SaveChangesAsync();
        }

        var enrollmentPairs = new List<(User Learner, Course Course)>();

        for (var courseIndex = 0; courseIndex < courses.Count; courseIndex++)
        {
            enrollmentPairs.Add((learners[(courseIndex * 2) % learners.Count], courses[courseIndex]));
            enrollmentPairs.Add((learners[(courseIndex * 2 + 1) % learners.Count], courses[courseIndex]));
        }

        var enrollments = enrollmentPairs
            .GroupBy(pair => (pair.Learner.Id, pair.Course.CourseId))
            .Select(group => new Enrollment
            {
                EnrollmentId = Guid.NewGuid(),
                LearnerId = group.Key.Id,
                CourseId = group.Key.CourseId,
                EnrollmentStatus = EnrollmentStatus.Active,
                EnrolledAt = now.AddDays(-faker.Random.Int(1, 20))
            })
            .ToList();

        ctx.Enrollments.AddRange(enrollments);
        await ctx.SaveChangesAsync();

        var payments = enrollments
            .GroupBy(enrollment => enrollment.CourseId)
            .Select(group => new Payment
            {
                LearnerId = group.First().LearnerId,
                CourseId = group.Key,
                Amount = courses.First(course => course.CourseId == group.Key).Price,
                Status = PaymentStatus.Success,
                TransactionReference = $"TXN-{Guid.NewGuid():N}",
                EnrollmentId = group.First().EnrollmentId,
                CreatedAt = now.AddDays(-faker.Random.Int(1, 15)),
                CompletedAt = now.AddDays(-faker.Random.Int(0, 1))
            })
            .ToList();

        ctx.Payments.AddRange(payments);
        await ctx.SaveChangesAsync();

        var lessonProgress = enrollments
            .Select(enrollment =>
            {
                var completed = faker.Random.Double() < 0.65;

                return new LessonProgress
                {
                    ProgressId = Guid.NewGuid(),
                    LearnerId = enrollment.LearnerId,
                    LessonId = lessonsByCourse[enrollment.CourseId].First().LessonId,
                    CourseId = enrollment.CourseId,
                    IsCompleted = completed,
                    CompletedAt = completed ? now.AddDays(-faker.Random.Int(0, 10)) : null,
                    LastAccessedAt = now.AddDays(-faker.Random.Int(0, 3))
                };
            })
            .ToList();

        ctx.LessonProgresses.AddRange(lessonProgress);
        await ctx.SaveChangesAsync();

        var notifications = learners.Take(4)
            .Select(learner => new Notification
            {
                NotificationId = Guid.NewGuid(),
                UserId = learner.Id,
                Title = "Welcome to EduConnect",
                Message = faker.Lorem.Sentence(),
                Type = NotificationType.General,
                IsRead = false,
                CreatedAt = now.AddDays(-faker.Random.Int(0, 7))
            })
            .ToList();

        notifications.Add(new Notification
        {
            NotificationId = Guid.NewGuid(),
            UserId = institution.Id,
            Title = "Institution profile approved",
            Message = "Your institution profile has been verified.",
            Type = NotificationType.InstitutionVerification,
            IsRead = true,
            CreatedAt = now.AddDays(-1)
        });

        ctx.Notifications.AddRange(notifications);
        await ctx.SaveChangesAsync();

        Console.WriteLine("Database seeded successfully with Bogus.");
    }

    private static async Task EnsureThumbnailDemoCoursesAsync(PgDbContext ctx)
    {
        var hasThumbnailDemo = await ctx.Courses.AnyAsync(c => c.Title == "Mobile Thumbnail Demo Course");
        var hasPlaceholderDemo = await ctx.Courses.AnyAsync(c => c.Title == "Mobile Placeholder Demo Course");

        if (hasThumbnailDemo && hasPlaceholderDemo)
            return;

        var institutionProfile = await ctx.InstitutionProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Status == InstitutionStatus.Verified);

        if (institutionProfile == null)
            return;

        var instructors = await ctx.Users
            .AsNoTracking()
            .Where(u => u.Role == UserRole.Instructor
                     && u.IsActive
                     && u.Verified == InstitutionStatus.Verified
                     && u.InstitutionProfileId == institutionProfile.ProfileId)
            .OrderBy(u => u.CreatedAt)
            .Take(2)
            .ToListAsync();

        if (instructors.Count == 0)
            return;

        var now = DateTime.UtcNow;
        var thumbnailFolder = Path.Combine(Directory.GetCurrentDirectory(), "Storage", "course-thumbnails");
        Directory.CreateDirectory(thumbnailFolder);
        var seededThumbnailFileName = "seed-course-thumb.png";
        var seededThumbnailPath = Path.Combine(thumbnailFolder, seededThumbnailFileName);

        if (!File.Exists(seededThumbnailPath))
        {
            var pngBytes = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO2QK5QAAAAASUVORK5CYII=");
            await File.WriteAllBytesAsync(seededThumbnailPath, pngBytes);
        }

        var seededThumbnailUrl = $"/course-thumbnails/{seededThumbnailFileName}";

        if (!hasThumbnailDemo)
        {
            ctx.Courses.Add(new Course
            {
                Title = "Mobile Thumbnail Demo Course",
                Description = "Seeded course that includes a thumbnail image for mobile verification.",
                Category = "Programming",
                Mode = Mode.SelfPaced,
                Price = 0,
                CourseStatus = CourseStatus.Published,
                Level = "Beginner",
                ThumbnailUrl = seededThumbnailUrl,
                InstitutionId = institutionProfile.ProfileId,
                OwnerUserId = instructors[0].Id,
                CreatedAt = now,
                UpdatedAt = now
            });
        }

        if (!hasPlaceholderDemo)
        {
            var owner = instructors.Count > 1 ? instructors[1] : instructors[0];
            ctx.Courses.Add(new Course
            {
                Title = "Mobile Placeholder Demo Course",
                Description = "Seeded course without thumbnail so mobile shows the placeholder icon.",
                Category = "Design",
                Mode = Mode.SelfPaced,
                Price = 0,
                CourseStatus = CourseStatus.Published,
                Level = "Beginner",
                ThumbnailUrl = null,
                InstitutionId = institutionProfile.ProfileId,
                OwnerUserId = owner.Id,
                CreatedAt = now,
                UpdatedAt = now
            });
        }

        await ctx.SaveChangesAsync();
    }

    private static User CreateUser(
        Faker faker,
        UserRole role,
        DateTime createdAt,
        string password,
        Guid? institutionProfileId = null,
        InstitutionStatus verified = InstitutionStatus.Pending,
        string? verifiedBy = null,
        string? fullName = null,
        string? email = null,
        string? phoneNumber = null,
        bool isEmailVerified = false,
        DateTime? emailVerifiedAt = null)
    {
        return new User
        {
            FullName = fullName ?? faker.Name.FullName(),
                Email = email ?? GenerateUniqueEmail(faker),
            PhoneNumber = phoneNumber,
            PasswordHash = HashPassword(password),
            Role = role,
            InstitutionProfileId = institutionProfileId,
            Verified = verified,
            VerifiedBy = verifiedBy,
            IsActive = true,
            IsEmailVerified = isEmailVerified,
            EmailVerifiedAt = emailVerifiedAt,
            CreatedAt = createdAt,
            UpdatedAt = createdAt.AddDays(1)
        };
    }

    private static string HashPassword(string password)
    {
        return BCrypt.Net.BCrypt.EnhancedHashPassword(password, 13);
    }

    private static string ExtractTopic(string title)
    {
        var suffix = " Masterclass";
        return title.EndsWith(suffix, StringComparison.Ordinal)
            ? title[..^suffix.Length]
            : title;
    }

    private static string GenerateUniqueEmail(Faker faker)
    {
        // Build a simple unique email using the faker plus a GUID to avoid collisions
        var local = faker.Internet.UserName().Replace(" ", ".");
        var domain = faker.Internet.DomainName();
        return $"{local}.{Guid.NewGuid():N}@{domain}".ToLowerInvariant();
    }
}
namespace EduConnect.Dtos;

public class PlatformStatsDto
{
    public int TotalUsers { get; set; }
    public int TotalLearners { get; set; }
    public int TotalInstructors { get; set; }
    public int TotalInstitutions { get; set; }

    public int TotalCourses { get; set; }
    public int PublishedCourses { get; set; }
    public int DraftCourses { get; set; }

    public int TotalEnrollments { get; set; }
    public int ActiveEnrollments { get; set; }

    public int TotalAssessments { get; set; }
    public int TotalSubmissions { get; set; }
    public int GradedSubmissions { get; set; }

    public int TotalCertificates { get; set; }
    public int PendingVerifications { get; set; }
    public int TotalNotifications { get; set; }
    public int PendingInstitutionVerifications { get; set; }
}

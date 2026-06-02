using EduConnect.Enums;

namespace EduConnect.Dtos;

public class InstitutionStatsDto
{
    public Guid InstitutionProfileId { get; set; }
    public string OrganizationName { get; set; } = string.Empty;
    public InstitutionStatus Status { get; set; }

    public int CourseCount { get; set; }
    public int InstructorCount { get; set; }
    public int ActiveEnrollments { get; set; }
    public int PendingInstructorReviews { get; set; }

    // Revenue is optional; absent if payments schema not available
    public double TotalRevenue { get; set; }
}

namespace EduConnect.Dtos;

public class EnrollDto
{
  public required Guid CourseId { get; set; }
}

public class EnrollByAdminDto
{
  public required Guid LearnerId { get; set; }
  public required Guid CourseId { get; set; }
}

public class UnenrollDto
{
  public required Guid CourseId { get; set; }
}

public class UnenrollByAdminDto
{
  public required Guid LearnerId { get; set; }
  public required Guid CourseId { get; set; }
}

public class EnrollmentResponseDto
{
    public Guid EnrollmentId { get; set; }
    public Guid LearnerId { get; set; }
    public string LearnerName { get; set; } = string.Empty;
    public Guid CourseId { get; set; }
    public string CourseTitle { get; set; } = string.Empty;
    public EduConnect.Enums.EnrollmentStatus Status { get; set; }
    public DateTime EnrolledAt { get; set; }
}
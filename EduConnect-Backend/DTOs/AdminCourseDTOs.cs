using EduConnect.Enums;
using EduConnect.Models;

namespace EduConnect.Dtos;

public class AdminCourseActionDto
{
    public CourseStatus? CourseStatus { get; set; }
    public bool ConfirmDelete { get; set; }
}

public class AdminCourseListDto
{
    public Guid CourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public CourseStatus CourseStatus { get; set; }
    public double Price { get; set; }
    public int ActiveEnrollments { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class AdminDeleteCourseResultDto
{
    public bool Deleted { get; set; }
    public string Message { get; set; } = string.Empty;
    public int ActiveEnrollments { get; set; }
}

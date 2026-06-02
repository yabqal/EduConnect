using EduConnect.Enums;

namespace EduConnect.Dtos;

public class CreateCourseDto
{
    public required string Title { get; set; }
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public Mode Mode { get; set; }
    public double Price { get; set; }
    public CourseStatus CourseStatus { get; set; } = CourseStatus.Draft;
    public string Level { get; set; } = string.Empty;
    public Guid? PrerequisiteCourseId { get; set; }
    public Guid? InstitutionId { get; set; }
    /// <summary>Admin only: assign course owner instructor (must belong to InstitutionId).</summary>
    public Guid? OwnerInstructorId { get; set; }
    public IFormFile? Thumbnail { get; set; }
}

public class AddCourseInstructorDto
{
    public required Guid InstructorId { get; set; }
    public string Role { get; set; } = "Instructor";
}

public class CourseInstructorDto
{
    public required Guid InstructorId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
}

public class CreateModuleDto
{
    public required Guid  CourseId { get; set; }
    public required string Title { get; set; }
    public string Description { get; set; } = string.Empty;
    public int OrderIndex { get; set; }
    public ModuleStatus ModuleStatus { get; set; } = ModuleStatus.Draft;
}

public class CreateLessonDto
{
    public required Guid ModuleId { get; set; }
    public required string Title { get; set; }
    public int OrderIndex { get; set; }
    public string Summary { get; set; } = string.Empty;
    public LessonStatus LessonStatus { get; set; } = LessonStatus.Draft;
}

public class CreateMaterialDto
{
    public Guid LessonId { get; set; }
    public MaterialType MaterialType { get; set; }
    public string Description { get; set; } = string.Empty;
    // Used only if MaterialType == Text
    public string? TextContent { get; set; }
    // Used if MaterialType != Text
    public IFormFile? File { get; set; }
    public int OrderIndex { get; set; }
}

public class UpdateCourseDto
{
    public string? Title { get; set; }
    public string? Description { get; set; }
    public string? Category { get; set; }
    public Mode? Mode { get; set; }
    public double? Price { get; set; }
    public CourseStatus? CourseStatus { get; set; }
    public string? Level { get; set; }
    public Guid? PrerequisiteCourseId { get; set; }
    public Guid? InstitutionId { get; set; }
}

public class UpdateCourseThumbnailDto
{
    public IFormFile? Thumbnail { get; set; }
    public bool RemoveThumbnail { get; set; } = false;
}

public class UpdateModuleDto
{
    public string? Title { get; set; }
    public string? Description { get; set; }
    public int? OrderIndex { get; set; }
    public ModuleStatus? ModuleStatus { get; set; }
}

public class UpdateLessonDto
{
    public string? Title { get; set; }
    public string? Summary { get; set; }
    public int? OrderIndex { get; set; }
    public LessonStatus? LessonStatus { get; set; }
}

public class UpdateMaterialDto
{
    public string? Description { get; set; }
    public int? OrderIndex { get; set; }
    public MaterialStatus? MaterialStatus { get; set; }
    public string? TextContent { get; set; }
    public IFormFile? File { get; set; }
}

public class ReorderDto
{
    public List<Guid> OrderedIds { get; set; } = new();
}
namespace EduConnect.Dtos;

public class CourseSearchParams : PaginationParams
{
    public string? Query { get; set; }
    public string? Category { get; set; }
    public string? Mode { get; set; }
    public string? Level { get; set; }
    public double? MinPrice { get; set; }
    public double? MaxPrice { get; set; }
}

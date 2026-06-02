using EduConnect.Services.Interfaces;

namespace EduConnect.Services;

public class FileStorageService : IFileStorageService
{
    private readonly IWebHostEnvironment _environment;

    public FileStorageService(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    public async Task<(string contentUrl, string fileName, long fileSize, string mimeType)> SaveFileAsync(IFormFile file, string folderName)
    {
        var rootPath = Path.Combine(_environment.ContentRootPath, "Storage", folderName);

        if (!Directory.Exists(rootPath))
            Directory.CreateDirectory(rootPath);

        var uniqueName = $"{Guid.NewGuid()}_{file.FileName}";
        var fullPath = Path.Combine(rootPath, uniqueName);

        using var stream = new FileStream(fullPath, FileMode.Create);
        await file.CopyToAsync(stream);

        return (uniqueName, file.FileName, file.Length, file.ContentType);
    }
}
namespace EduConnect.Services.Interfaces;

public interface IFileStorageService
{
    Task<(string contentUrl, string fileName, long fileSize, string mimeType)> SaveFileAsync(IFormFile file, string folderName);
}
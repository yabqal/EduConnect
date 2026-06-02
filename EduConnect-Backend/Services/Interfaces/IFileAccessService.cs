namespace EduConnect.Services.Interfaces;

public interface IFileAccessService
{
    string CreateToken(string filePath, TimeSpan? ttl = null);
    bool TryGetPath(string token, out string filePath);
    void Invalidate(string token);
}

using Microsoft.Extensions.Caching.Memory;
using EduConnect.Services.Interfaces;

namespace EduConnect.Services;

public class FileAccessService : IFileAccessService
{
    private readonly IMemoryCache _cache;
    private readonly TimeSpan _defaultTtl;

    public FileAccessService(IMemoryCache cache, IConfiguration configuration)
    {
        _cache = cache;
        var minutes = 10;
        if (int.TryParse(configuration["FileAccess:TokenMinutes"], out var configured))
            minutes = configured;
        _defaultTtl = TimeSpan.FromMinutes(minutes);
    }

    public string CreateToken(string filePath, TimeSpan? ttl = null)
    {
        var token = Guid.NewGuid().ToString("N");
        _cache.Set(token, filePath, ttl ?? _defaultTtl);
        return token;
    }

    public bool TryGetPath(string token, out string filePath)
    {
        if (_cache.TryGetValue(token, out string? path) && !string.IsNullOrWhiteSpace(path))
        {
            filePath = path;
            return true;
        }

        filePath = string.Empty;
        return false;
    }

    public void Invalidate(string token)
    {
        _cache.Remove(token);
    }
}

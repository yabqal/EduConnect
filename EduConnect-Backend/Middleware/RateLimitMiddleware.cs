using System.Collections.Concurrent;
using System.Net;

namespace EduConnect.Middleware;

public class RateLimitMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ConcurrentDictionary<string, RequestCounter> _counters = new();
    private const int MaxRequests = 10;
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);

    public RateLimitMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        if (!IsAuthRequest(context.Request.Path))
        {
            await _next(context);
            return;
        }

        var key = GetClientKey(context);
        var now = DateTime.UtcNow;

        var counter = _counters.GetOrAdd(key, _ => new RequestCounter(now));

        lock (counter.Lock)
        {
            if (now - counter.WindowStart > Window)
            {
                counter.WindowStart = now;
                counter.Count = 0;
            }

            counter.Count += 1;
            if (counter.Count > MaxRequests)
            {
                context.Response.StatusCode = (int)HttpStatusCode.TooManyRequests;
                context.Response.ContentType = "application/json";
                var payload = "{\"message\":\"Too many requests. Please try again later.\"}";
                context.Response.WriteAsync(payload).GetAwaiter().GetResult();
                return;
            }
        }

        await _next(context);
    }

    private static bool IsAuthRequest(PathString path)
    {
        return path.HasValue && path.Value!.StartsWith("/api/auth", StringComparison.OrdinalIgnoreCase);
    }

    private static string GetClientKey(HttpContext context)
    {
        var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return $"{ip}:/api/auth";
    }

    private sealed class RequestCounter
    {
        public RequestCounter(DateTime windowStart)
        {
            WindowStart = windowStart;
        }

        public DateTime WindowStart { get; set; }
        public int Count { get; set; }
        public object Lock { get; } = new();
    }
}

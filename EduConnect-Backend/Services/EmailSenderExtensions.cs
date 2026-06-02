using Microsoft.Extensions.DependencyInjection;

namespace EduConnect.Services
{
    public static class EmailSenderExtensions
    {
        public static IServiceCollection AddEmailSender(this IServiceCollection services)
        {
            services.AddSingleton<IEmailSender, MailKitEmailSender>();
            return services;
        }
    }
}
using System.Text.Json;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace EduConnect.Services
{
    public class MailKitEmailSender : IEmailSender
    {
        private readonly IConfiguration _config;
        private readonly ILogger<MailKitEmailSender> _logger;
        private SmtpSettings _smtpSettings;

        public MailKitEmailSender(IConfiguration config, ILogger<MailKitEmailSender> logger)
        {
            _config = config;
            _logger = logger;
            _smtpSettings = _config.GetSection("Smtp").Get<SmtpSettings>() ?? new SmtpSettings();
        }

        public async Task SendEmailAsync(string to, string subject, string textBody, string? htmlBody = null)
        {
            if (string.IsNullOrWhiteSpace(_smtpSettings.Host))
                throw new InvalidOperationException("SMTP is not configured. Set the Smtp section in appsettings or environment variables.");

            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(
                string.IsNullOrWhiteSpace(_smtpSettings.FromName) ? "EduConnect" : _smtpSettings.FromName,
                string.IsNullOrWhiteSpace(_smtpSettings.FromAddress) ? _smtpSettings.User : _smtpSettings.FromAddress));
            message.To.Add(MailboxAddress.Parse(to));
            message.Subject = subject;
            var bodyBuilder = new BodyBuilder { TextBody = textBody };
            if (!string.IsNullOrEmpty(htmlBody))
                bodyBuilder.HtmlBody = htmlBody;
            message.Body = bodyBuilder.ToMessageBody();

            using var client = new SmtpClient();
            client.Timeout = 10000; // 10 seconds timeout instead of 100s
            try
            {
                await client.ConnectAsync(_smtpSettings.Host, _smtpSettings.Port, GetSocketOptions(_smtpSettings));

                if (!string.IsNullOrWhiteSpace(_smtpSettings.User))
                    await client.AuthenticateAsync(_smtpSettings.User, _smtpSettings.Pass);

                await client.SendAsync(message);
                await client.DisconnectAsync(true);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email to {To}. Network or authentication error.", to);
                // We re-throw so the caller knows the email wasn't sent, but it fails fast instead of hanging.
                throw new InvalidOperationException("Failed to connect to email server. Please try again later.", ex);
            }

            _logger.LogInformation("Email sent to {To} with subject {Subject}", to, subject);
        }

        private static SecureSocketOptions GetSocketOptions(SmtpSettings settings)
        {
            if (!settings.UseSsl)
                return SecureSocketOptions.None;

            return settings.Port == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls;
        }
    }
}
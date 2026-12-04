using System.Collections.Concurrent;
using System.Net;
using System.Net.Mail;
using AnindoPortfolio.Models;

namespace AnindoPortfolio.Services;

// Sends contact-form messages to Anindo's inbox by email (SMTP).
// The email settings live in appsettings.Secrets.json (never on GitHub).
public class ContactMailer
{
    private readonly IConfiguration _config;
    private readonly ILogger<ContactMailer> _log;
    private readonly IWebHostEnvironment _env;

    // Simple spam guard: at most 5 messages per visitor per hour
    private static readonly ConcurrentDictionary<string, List<DateTime>> Recent = new();

    public ContactMailer(IConfiguration config, ILogger<ContactMailer> log, IWebHostEnvironment env)
    {
        _config = config;
        _log = log;
        _env = env;
    }

    public bool TooMany(string visitor)
    {
        var now = DateTime.UtcNow;
        var list = Recent.GetOrAdd(visitor, _ => new List<DateTime>());
        lock (list)
        {
            list.RemoveAll(t => now - t > TimeSpan.FromHours(1));
            if (list.Count >= 5) return true;
            list.Add(now);
            return false;
        }
    }

    public async Task<bool> SendAsync(ContactMessage m)
    {
        var s = _config.GetSection("Contact");
        var host = s["SmtpHost"];
        var user = s["SmtpUser"];
        var pass = s["SmtpPassword"];
        var to = s["ToEmail"];

        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(user) ||
            string.IsNullOrWhiteSpace(pass) || string.IsNullOrWhiteSpace(to))
        {
            _log.LogWarning("Contact form: email settings are missing, message saved to file only.");
            SaveCopy(m);
            return false;
        }

        try
        {
            using var mail = new MailMessage
            {
                From = new MailAddress(user, "Portfolio contact form"),
                Subject = $"[Portfolio] {m.Topic} from {m.Name}",
                Body = $"Name: {m.Name}\nEmail: {m.Email}\nTopic: {m.Topic}\n\n{m.Message}\n\n— Sent from anindomahmood.runasp.net",
                IsBodyHtml = false
            };
            mail.To.Add(to);
            mail.ReplyToList.Add(new MailAddress(m.Email, m.Name));   // press Reply to answer the visitor

            using var smtp = new SmtpClient(host, int.TryParse(s["SmtpPort"], out var port) ? port : 587)
            {
                EnableSsl = true,
                Credentials = new NetworkCredential(user, pass)
            };
            await smtp.SendMailAsync(mail);
            return true;
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "Contact form: sending the email failed.");
            SaveCopy(m);
            return false;
        }
    }

    // Backup: keep a copy on the server if email is not set up or fails
    private void SaveCopy(ContactMessage m)
    {
        try
        {
            var dir = Path.Combine(_env.ContentRootPath, "App_Data");
            Directory.CreateDirectory(dir);
            File.AppendAllText(Path.Combine(dir, "messages.txt"),
                $"--- {DateTime.UtcNow:u}\n{m.Name} <{m.Email}> · {m.Topic}\n{m.Message}\n\n");
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "Contact form: could not save a copy.");
        }
    }
}

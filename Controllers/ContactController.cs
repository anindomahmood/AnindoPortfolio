using AnindoPortfolio.Models;
using AnindoPortfolio.Services;
using Microsoft.AspNetCore.Mvc;

namespace AnindoPortfolio.Controllers;

// Receives the "Send a message" form (POST /contact)
public class ContactController : Controller
{
    private static readonly string[] Topics =
        { "Research collaboration", "Project collaboration", "Question about my work", "Just saying hi" };

    private readonly ContactMailer _mailer;

    public ContactController(ContactMailer mailer)
    {
        _mailer = mailer;
    }

    [HttpPost("contact")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Send([FromForm] ContactMessage message)
    {
        // Spam bot filled the hidden field: pretend it worked
        if (!string.IsNullOrEmpty(message.Website))
            return Json(new { ok = true });

        if (!ModelState.IsValid)
            return BadRequest(new { ok = false, error = "Please fill in your name, a valid email and a message (at least 10 characters)." });

        if (!Topics.Contains(message.Topic))
            message.Topic = Topics[0];

        var visitor = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        if (_mailer.TooMany(visitor))
            return StatusCode(429, new { ok = false, error = "Too many messages. Please try again later or email me directly." });

        var sent = await _mailer.SendAsync(message);
        if (!sent)
            return StatusCode(503, new { ok = false, error = "Sorry, the message could not be sent right now. Please email me at anindomahmood1@gmail.com." });

        return Json(new { ok = true });
    }
}

using System.ComponentModel.DataAnnotations;

namespace AnindoPortfolio.Models;

// What a visitor sends from the "Send a message" form
public class ContactMessage
{
    [Required, StringLength(80)]
    public string Name { get; set; } = "";

    [Required, EmailAddress, StringLength(120)]
    public string Email { get; set; } = "";

    [StringLength(40)]
    public string Topic { get; set; } = "Research collaboration";

    [Required, StringLength(4000, MinimumLength = 10)]
    public string Message { get; set; } = "";

    // Hidden field that people never see. Spam bots fill it in, so a
    // message with anything here is quietly ignored.
    public string? Website { get; set; }
}

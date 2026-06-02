namespace MitoDO.Models;

using System.ComponentModel.DataAnnotations;

public class Note
{
    public int Id { get; set; }
    public int UserId { get; set; }

    [Required]
    [StringLength(300, MinimumLength = 1)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(10000)]
    public string Content { get; set; } = string.Empty;

    [StringLength(50)]
    public string Category { get; set; } = "General";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
}

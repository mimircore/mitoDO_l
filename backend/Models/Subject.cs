using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace MitoDO.Models;

public class Subject
{
    public int Id { get; set; }
    
    public int UserId { get; set; }
    public User User { get; set; } = null!;

    [Required]
    public string Name { get; set; } = string.Empty;

    public int TotalLabs { get; set; } = 0;

    // Stored as a JSON array of floats/nulls for simplicity in SQLite 
    public string LabGradesJson { get; set; } = "[]";

    public float? Attestation1 { get; set; }
    public float? Attestation2 { get; set; }
    public float? ExamGrade { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Helper properties (not mapped directly to DB columns if we calculate on the fly, 
    // but the frontend will also calculate this. To keep it simple, we just return the raw data
    // and let frontend handle it, or we can send it calculated).
}

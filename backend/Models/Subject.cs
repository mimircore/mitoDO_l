using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace MitoDO.Models;

public class Subject
{
    public int Id { get; set; }
    
    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int? SemesterId { get; set; }
    public Semester? Semester { get; set; }

    [Required]
    [StringLength(200, MinimumLength = 1, ErrorMessage = "Name must be 1-200 characters.")]
    public string Name { get; set; } = string.Empty;

    [Range(1, 50, ErrorMessage = "TotalLabs must be between 1 and 50.")]
    public int TotalLabs { get; set; } = 0;

    // Stored as a JSON array of floats/nulls for simplicity in SQLite 
    public string LabGradesJson { get; set; } = "[]";

    [Range(0, 10, ErrorMessage = "Grade must be 0-10.")]
    public float? Attestation1 { get; set; }
    [Range(0, 10, ErrorMessage = "Grade must be 0-10.")]
    public float? Attestation2 { get; set; }
    [Range(0, 10, ErrorMessage = "Grade must be 0-10.")]
    public float? IndividualGrade { get; set; }
    [Range(0, 10, ErrorMessage = "Grade must be 0-10.")]
    public float? ExamGrade { get; set; }
    [Range(0, 10, ErrorMessage = "Grade must be 0-10.")]
    public float? GoalGrade { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Helper properties (not mapped directly to DB columns if we calculate on the fly, 
    // but the frontend will also calculate this. To keep it simple, we just return the raw data
    // and let frontend handle it, or we can send it calculated).
}

using System.ComponentModel.DataAnnotations;

namespace MitoDO.Dtos;

// ── Auth ──────────────────────────────────────────────
public record RegisterDto(
    [Required][StringLength(50, MinimumLength = 3)] string Username,
    [Required][StringLength(100, MinimumLength = 6)] string Password
);

public record LoginDto(
    [Required] string Username,
    [Required] string Password
);

// ── Tasks ──────────────────────────────────────────────
public record CreateTaskDto(
    [Required][StringLength(300, MinimumLength = 1)] string Title,
    string? Description,
    DateTime? StartDate,
    DateTime? Deadline,
    int? SubjectId
);

public record UpdateTaskDto(
    [StringLength(300, MinimumLength = 1)] string? Title,
    string? Description,
    DateTime? StartDate,
    DateTime? Deadline,
    string? Status,
    int? SubjectId,
    bool ClearSubject = false
);

// ── Notes ──────────────────────────────────────────────
public record CreateNoteDto(
    [Required][StringLength(300, MinimumLength = 1)] string Title,
    [Required][StringLength(10000)] string Content
);

public record UpdateNoteDto(
    [StringLength(300, MinimumLength = 1)] string? Title,
    [StringLength(10000)] string? Content
);

// ── Subjects ──────────────────────────────────────────
public record CreateSubjectDto(
    [Required][StringLength(200, MinimumLength = 1)] string Name,
    [Range(1, 50)] int TotalLabs,
    int? SemesterId
);

public record UpdateSubjectDto(
    [StringLength(200, MinimumLength = 1)] string? Name,
    [Range(1, 50)] int? TotalLabs,
    string? LabGradesJson,
    [Range(0, 10)] float? Attestation1,
    [Range(0, 10)] float? Attestation2,
    [Range(0, 10)] float? IndividualGrade,
    [Range(0, 10)] float? ExamGrade,
    int? SemesterId,
    [Range(0, 10)] float? GoalGrade
);

// ── Semesters ──────────────────────────────────────────
public record CreateSemesterDto(
    [Required][StringLength(100, MinimumLength = 1)] string Name
);

public record UpdateSemesterDto(
    [StringLength(100, MinimumLength = 1)] string? Name,
    bool? IsArchived
);

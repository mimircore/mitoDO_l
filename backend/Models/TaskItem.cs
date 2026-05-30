namespace MitoDO.Models;

public enum TaskStatus
{
    Pending,
    Completed,
    Overdue
}

public class TaskItem
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int? SubjectId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? Deadline { get; set; }
    public TaskStatus Status { get; set; } = TaskStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }

    public User User { get; set; } = null!;
    public Subject? Subject { get; set; }
}

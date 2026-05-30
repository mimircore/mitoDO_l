using Microsoft.EntityFrameworkCore;
using MitoDO.Data;
using MitoDO.Dtos;
using MitoDO.Models;
using TaskStatus = MitoDO.Models.TaskStatus;

namespace MitoDO.Services;

public class TasksService
{
    private readonly AppDbContext _db;

    public TasksService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<TaskItem>> GetAllAsync(int userId)
    {
        var tasks = await _db.Tasks
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();

        // Auto-update Overdue status
        var now = DateTime.UtcNow;
        bool changed = false;
        foreach (var task in tasks)
        {
            if (task.Status == TaskStatus.Pending && task.Deadline.HasValue && task.Deadline.Value < now)
            {
                task.Status = TaskStatus.Overdue;
                changed = true;
            }
        }
        if (changed) await _db.SaveChangesAsync();

        return tasks;
    }

    public async Task<TaskItem?> GetByIdAsync(int id, int userId)
        => await _db.Tasks.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);

    public async Task<TaskItem> CreateAsync(int userId, CreateTaskDto dto)
    {
        var task = new TaskItem
        {
            UserId = userId,
            Title = dto.Title,
            Description = dto.Description,
            StartDate = dto.StartDate,
            Deadline = dto.Deadline,
            SubjectId = dto.SubjectId,
            Status = TaskStatus.Pending,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        // Immediately mark Overdue if deadline already passed
        if (task.Deadline.HasValue && task.Deadline.Value < DateTime.UtcNow)
            task.Status = TaskStatus.Overdue;

        _db.Tasks.Add(task);
        await _db.SaveChangesAsync();
        return task;
    }

    public async Task<TaskItem?> UpdateAsync(int id, int userId, UpdateTaskDto dto)
    {
        var task = await _db.Tasks.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);
        if (task == null) return null;

        task.Title = dto.Title ?? task.Title;
        task.Description = dto.Description ?? task.Description;
        task.StartDate = dto.StartDate ?? task.StartDate;
        task.Deadline = dto.Deadline ?? task.Deadline;

        if (dto.ClearSubject)
            task.SubjectId = null;
        else if (dto.SubjectId.HasValue)
            task.SubjectId = dto.SubjectId.Value;

        if (dto.Status != null && Enum.TryParse<TaskStatus>(dto.Status, out var parsed))
            task.Status = parsed;

        if (task.Status != TaskStatus.Completed)
        {
            task.CompletedAt = null;
            if (task.Deadline.HasValue && task.Deadline.Value < DateTime.UtcNow)
                task.Status = TaskStatus.Overdue;
            else
                task.Status = TaskStatus.Pending;
        }
        else if (!task.CompletedAt.HasValue)
        {
            task.CompletedAt = DateTime.UtcNow;
        }

        task.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return task;
    }

    public async Task<bool> DeleteAsync(int id, int userId)
    {
        var task = await _db.Tasks.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);
        if (task == null) return false;
        _db.Tasks.Remove(task);
        await _db.SaveChangesAsync();
        return true;
    }
}

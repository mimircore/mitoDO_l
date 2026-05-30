using Microsoft.EntityFrameworkCore;
using MitoDO.Data;
using MitoDO.Models;
using TaskStatus = MitoDO.Models.TaskStatus;

namespace MitoDO.Services;

public class AnalyticsService
{
    private readonly AppDbContext _db;

    public AnalyticsService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<AnalyticsSummary> GetSummaryAsync(int userId)
    {
        var tasks = await _db.Tasks.Where(t => t.UserId == userId).ToListAsync();
        var now = DateTime.UtcNow;

        // Auto-mark overdue
        foreach (var t in tasks)
            if (t.Status == TaskStatus.Pending && t.Deadline.HasValue && t.Deadline.Value < now)
                t.Status = TaskStatus.Overdue;

        await _db.SaveChangesAsync();

        var pending = tasks.Count(t => t.Status == TaskStatus.Pending);
        var completed = tasks.Count(t => t.Status == TaskStatus.Completed);
        var overdue = tasks.Count(t => t.Status == TaskStatus.Overdue);

        // Weekly progress: completions per day for last 30 days
        var from = now.AddDays(-29).Date;
        var weeklyData = tasks
            .Where(t => t.Status == TaskStatus.Completed && t.UpdatedAt.Date >= from)
            .GroupBy(t => t.UpdatedAt.Date)
            .Select(g => new DayCount(g.Key.ToString("yyyy-MM-dd"), g.Count()))
            .OrderBy(d => d.Date)
            .ToList();

        // Streak: consecutive days with at least one completed task (up to today)
        var completedDates = tasks
            .Where(t => t.Status == TaskStatus.Completed && t.CompletedAt.HasValue)
            .Select(t => t.CompletedAt!.Value.Date)
            .Distinct()
            .ToHashSet();

        int streak = 0;
        var checkDate = now.Date;
        // If nothing completed today, start checking from yesterday
        if (!completedDates.Contains(checkDate))
            checkDate = checkDate.AddDays(-1);

        while (completedDates.Contains(checkDate))
        {
            streak++;
            checkDate = checkDate.AddDays(-1);
        }

        return new AnalyticsSummary(pending, completed, overdue, weeklyData, streak);
    }
}

public record DayCount(string Date, int Count);
public record AnalyticsSummary(int Pending, int Completed, int Overdue, List<DayCount> WeeklyProgress, int Streak);

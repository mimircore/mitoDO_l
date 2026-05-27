using Microsoft.EntityFrameworkCore;
using MitoDO.Data;
using MitoDO.Dtos;
using MitoDO.Models;

namespace MitoDO.Services;

public class SemestersService
{
    private readonly AppDbContext _db;

    public SemestersService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<Semester>> GetAllAsync(int userId)
    {
        return await _db.Semesters
            .Where(s => s.UserId == userId)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync();
    }

    public async Task<Semester> CreateAsync(int userId, CreateSemesterDto dto)
    {
        var semester = new Semester
        {
            UserId = userId,
            Name = dto.Name,
            CreatedAt = DateTime.UtcNow
        };
        _db.Semesters.Add(semester);
        await _db.SaveChangesAsync();
        return semester;
    }

    public async Task<Semester?> UpdateAsync(int id, int userId, UpdateSemesterDto dto)
    {
        var semester = await _db.Semesters.SingleOrDefaultAsync(s => s.Id == id && s.UserId == userId);
        if (semester == null) return null;
        
        if (dto.Name != null) semester.Name = dto.Name;
        if (dto.IsArchived.HasValue) semester.IsArchived = dto.IsArchived.Value;
        
        await _db.SaveChangesAsync();
        return semester;
    }

    public async Task<bool> DeleteAsync(int id, int userId)
    {
        var semester = await _db.Semesters.SingleOrDefaultAsync(s => s.Id == id && s.UserId == userId);
        if (semester == null) return false;

        // Unlink subjects from this semester (set SemesterId to null)
        var linkedSubjects = await _db.Subjects.Where(s => s.SemesterId == id).ToListAsync();
        foreach (var subj in linkedSubjects)
            subj.SemesterId = null;

        _db.Semesters.Remove(semester);
        await _db.SaveChangesAsync();
        return true;
    }
}

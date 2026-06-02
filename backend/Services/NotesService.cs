using Microsoft.EntityFrameworkCore;
using MitoDO.Data;
using MitoDO.Models;

namespace MitoDO.Services;

public class NotesService
{
    private readonly AppDbContext _db;

    public NotesService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<Note>> GetAllAsync(int userId)
        => await _db.Notes
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync();

    public async Task<Note?> GetByIdAsync(int id, int userId)
        => await _db.Notes.FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId);

    public async Task<Note> CreateAsync(int userId, NoteDto dto)
    {
        var note = new Note
        {
            UserId = userId,
            Title = dto.Title,
            Content = dto.Content,
            Category = dto.Category ?? "General",
            CreatedAt = DateTime.UtcNow
        };
        _db.Notes.Add(note);
        await _db.SaveChangesAsync();
        return note;
    }

    public async Task<Note?> UpdateAsync(int id, int userId, NoteDto dto)
    {
        var note = await _db.Notes.FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId);
        if (note == null) return null;
        note.Title = dto.Title;
        note.Content = dto.Content;
        if (dto.Category != null) note.Category = dto.Category;
        await _db.SaveChangesAsync();
        return note;
    }

    public async Task<bool> DeleteAsync(int id, int userId)
    {
        var note = await _db.Notes.FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId);
        if (note == null) return false;
        _db.Notes.Remove(note);
        await _db.SaveChangesAsync();
        return true;
    }
}

public record NoteDto(string Title, string Content, string? Category);

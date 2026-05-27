using Microsoft.EntityFrameworkCore;
using MitoDO.Data;
using MitoDO.Dtos;
using MitoDO.Models;
using System.Text.Json;

namespace MitoDO.Services;

public class SubjectsService
{
    private readonly AppDbContext _db;

    public SubjectsService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<Subject>> GetAllAsync(int userId)
    {
        return await _db.Subjects
            .Where(s => s.UserId == userId)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<Subject>> GetBySemesterAsync(int userId, int semesterId)
    {
        return await _db.Subjects
            .Where(s => s.UserId == userId && s.SemesterId == semesterId)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync();
    }

    public async Task<Subject> CreateAsync(int userId, CreateSubjectDto dto)
    {
        // default empty array with the length of TotalLabs
        var initialLabGrades = Enumerable.Repeat<float?>(null, dto.TotalLabs).ToArray();

        var subject = new Subject
        {
            UserId = userId,
            Name = dto.Name,
            TotalLabs = dto.TotalLabs,
            LabGradesJson = JsonSerializer.Serialize(initialLabGrades),
            SemesterId = dto.SemesterId,
            CreatedAt = DateTime.UtcNow
        };

        _db.Subjects.Add(subject);
        await _db.SaveChangesAsync();
        return subject;
    }

    public async Task<Subject?> UpdateAsync(int id, int userId, UpdateSubjectDto dto)
    {
        var subject = await _db.Subjects.SingleOrDefaultAsync(s => s.Id == id && s.UserId == userId);
        if (subject == null) return null;

        if (dto.Name != null) subject.Name = dto.Name;
        if (dto.TotalLabs.HasValue) 
        {
            // If they change TotalLabs, we'll reconcile the JSON array.
            int newTotal = dto.TotalLabs.Value;
            var currentLabs = JsonSerializer.Deserialize<List<float?>>(subject.LabGradesJson) ?? new List<float?>();
            if (newTotal > currentLabs.Count) {
                currentLabs.AddRange(Enumerable.Repeat<float?>(null, newTotal - currentLabs.Count));
            } else if (newTotal < currentLabs.Count) {
                currentLabs = currentLabs.Take(newTotal).ToList();
            }
            subject.LabGradesJson = JsonSerializer.Serialize(currentLabs);
            subject.TotalLabs = newTotal;
        }

        if (dto.LabGradesJson != null) subject.LabGradesJson = dto.LabGradesJson;
        
        // These can be null directly or explicit null setting, the DTO will provide what's given. Let's just override it if provided.
        // Wait, Dto values might just be null if they didn't send them. So let's check manually if the value is explicitly provided.
        // For simplicity, we can let the frontend send the full update payload everytime
        // Wait, the record properties above are nullable. 
        // We actually want them to update Attestations/Exam to null if they delete it.
        // Let's assume the frontend sends the *entire* entity on update.
        // Or we can use an approach where the Dto contains exactly what we want to set.
        // We will just set them directly if it's a full update from UI.
        
        // Let's assume frontend sends full object for Update
        subject.LabGradesJson = dto.LabGradesJson ?? subject.LabGradesJson;
        // if the DTO is partial, maybe we need to be careful with nulls...
        // We will define that the DTO for Update is ALWAYS the full state from UI for simplicity
        // Except Name and TotalLabs which is separate. Let's redefine Dto
        
        // Actually, simplest is to just apply whatever is in DTO blindly if it's there
        // But what if they want to clear a grade?
        // Let's assume the frontend sends the exact complete state when updating grades.
        subject.Attestation1 = dto.Attestation1;
        subject.Attestation2 = dto.Attestation2;
        subject.IndividualGrade = dto.IndividualGrade;
        subject.ExamGrade = dto.ExamGrade;
        subject.GoalGrade = dto.GoalGrade;

        await _db.SaveChangesAsync();
        return subject;
    }

    public async Task<bool> DeleteAsync(int id, int userId)
    {
        var subject = await _db.Subjects.SingleOrDefaultAsync(s => s.Id == id && s.UserId == userId);
        if (subject == null) return false;

        _db.Subjects.Remove(subject);
        await _db.SaveChangesAsync();
        return true;
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MitoDO.Dtos;
using MitoDO.Models;
using MitoDO.Services;
using System.Security.Claims;

namespace MitoDO.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SemestersController : ControllerBase
{
    private readonly SemestersService _service;

    public SemestersController(SemestersService service)
    {
        _service = service;
    }

    private int GetUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<ActionResult<List<Semester>>> GetSemesters()
    {
        return Ok(await _service.GetAllAsync(GetUserId()));
    }

    [HttpPost]
    public async Task<ActionResult<Semester>> CreateSemester([FromBody] CreateSemesterDto dto)
    {
        var semester = await _service.CreateAsync(GetUserId(), dto);
        return CreatedAtAction(nameof(GetSemesters), new { id = semester.Id }, semester);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<Semester>> UpdateSemester(int id, [FromBody] UpdateSemesterDto dto)
    {
        var semester = await _service.UpdateAsync(id, GetUserId(), dto);
        if (semester == null) return NotFound("Semester not found");
        return Ok(semester);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteSemester(int id)
    {
        var success = await _service.DeleteAsync(id, GetUserId());
        if (!success) return NotFound("Semester not found");
        return NoContent();
    }
}

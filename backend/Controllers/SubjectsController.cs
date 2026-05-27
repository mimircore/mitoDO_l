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
public class SubjectsController : ControllerBase
{
    private readonly SubjectsService _service;

    public SubjectsController(SubjectsService service)
    {
        _service = service;
    }

    private int GetUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<ActionResult<List<Subject>>> GetSubjects([FromQuery] int? semesterId)
    {
        if (semesterId.HasValue)
            return Ok(await _service.GetBySemesterAsync(GetUserId(), semesterId.Value));
        return Ok(await _service.GetAllAsync(GetUserId()));
    }

    [HttpPost]
    public async Task<ActionResult<Subject>> CreateSubject([FromBody] CreateSubjectDto dto)
    {
        var subject = await _service.CreateAsync(GetUserId(), dto);
        return CreatedAtAction(nameof(GetSubjects), new { id = subject.Id }, subject);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<Subject>> UpdateSubject(int id, [FromBody] UpdateSubjectDto dto)
    {
        var subject = await _service.UpdateAsync(id, GetUserId(), dto);
        if (subject == null) return NotFound("Subject not found");
        return Ok(subject);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteSubject(int id)
    {
        var success = await _service.DeleteAsync(id, GetUserId());
        if (!success) return NotFound("Subject not found");
        return NoContent();
    }
}

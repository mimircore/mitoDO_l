using Microsoft.AspNetCore.Mvc;
using MitoDO.Services;

namespace MitoDO.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AuthService _authService;

    public AuthController(AuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] AuthRequest req)
    {
        var (success, message, token) = await _authService.RegisterAsync(req.Username, req.Password);
        if (!success) return BadRequest(new { message });
        return Ok(new { message, token });
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] AuthRequest req)
    {
        var (success, message, token) = _authService.Login(req.Username, req.Password);
        if (!success) return Unauthorized(new { message });
        return Ok(new { message, token });
    }
}

public record AuthRequest(string Username, string Password);

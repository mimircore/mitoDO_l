using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using MitoDO.Dtos;
using MitoDO.Services;

namespace MitoDO.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AuthService _authService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(AuthService authService, ILogger<AuthController> logger)
    {
        _authService = authService;
        _logger      = logger;
    }

    private string ClientIp =>
        HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    [HttpPost("register")]
    [EnableRateLimiting("login")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        var username = dto.Username?.Trim() ?? string.Empty;
        var password = dto.Password ?? string.Empty;

        if (username.Length is < 3 or > 50)
            return BadRequest(new { message = "Username must be 3–50 characters." });

        if (password.Length < 8)
            return BadRequest(new { message = "Password must be at least 8 characters." });

        var (success, message, token) = await _authService.RegisterAsync(username, password);

        if (!success)
        {
            _logger.LogWarning(
                "SecurityEvent registration_failed Username={Username} IP={IP} Reason={Reason}",
                username, ClientIp, message);
            return BadRequest(new { message });
        }

        _logger.LogInformation(
            "SecurityEvent registration_success Username={Username} IP={IP}",
            username, ClientIp);

        return Ok(new { message, token });
    }

    [HttpPost("login")]
    [EnableRateLimiting("login")]
    public IActionResult Login([FromBody] LoginDto dto)
    {
        var username = dto.Username?.Trim() ?? string.Empty;
        var password = dto.Password ?? string.Empty;

        // Reject obviously malformed input before hitting the DB
        if (username.Length is 0 or > 50 || password.Length is 0 or > 128)
        {
            _logger.LogWarning(
                "SecurityEvent login_bad_input IP={IP}",
                ClientIp);
            return Unauthorized(new { message = "Invalid credentials." });
        }

        var (success, _, token) = _authService.Login(username, password);

        if (!success)
        {
            // Always log failed login with username for audit trail
            // but return the same generic message to prevent username enumeration
            _logger.LogWarning(
                "SecurityEvent login_failed Username={Username} IP={IP}",
                username, ClientIp);
            return Unauthorized(new { message = "Invalid credentials." });
        }

        _logger.LogInformation(
            "SecurityEvent login_success Username={Username} IP={IP}",
            username, ClientIp);

        return Ok(new { message = "Login successful.", token });
    }
}

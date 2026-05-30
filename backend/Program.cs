using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MitoDO.Data;
using MitoDO.Services;
using Serilog;
using Serilog.Events;

// ── Bootstrap logger (captures startup errors before DI is ready) ──────────
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Information()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    // ── Serilog: structured logging to console + rolling file ──────────────
    builder.Host.UseSerilog((ctx, services, cfg) =>
    {
        cfg
            .MinimumLevel.Information()
            // Suppress noisy EF/ASP.NET internals — only show warnings
            .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
            .MinimumLevel.Override("Microsoft.EntityFrameworkCore", LogEventLevel.Warning)
            .MinimumLevel.Override("Microsoft.AspNetCore.HttpsPolicy", LogEventLevel.Error)
            .MinimumLevel.Override("System.Net.Http", LogEventLevel.Warning)
            .Enrich.FromLogContext()
            // Human-readable console (dev-friendly)
            .WriteTo.Console(
                outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}")
            // Rolling file — new file each day, keep 30 days
            .WriteTo.File(
                path: "logs/mitodo-.log",
                rollingInterval: RollingInterval.Day,
                retainedFileCountLimit: 30,
                fileSizeLimitBytes: 50 * 1024 * 1024, // 50 MB hard cap per file
                rollOnFileSizeLimit: true,
                outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Message:lj}{NewLine}{Exception}")
            // Separate security-audit file — login attempts, rejections
            .WriteTo.Logger(lc => lc
                .Filter.ByIncludingOnly(e =>
                    e.Properties.ContainsKey("SecurityEvent"))
                .WriteTo.File(
                    path: "logs/security-.log",
                    rollingInterval: RollingInterval.Day,
                    retainedFileCountLimit: 90, // keep 3 months of security logs
                    outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Message:lj}{NewLine}"));
    });

    // ── Suppress Kestrel "Server" header ────────────────────────────────────
    builder.WebHost.ConfigureKestrel(k => k.AddServerHeader = false);

    // ── Database ─────────────────────────────────────────────────────────────
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));

    // ── Services ─────────────────────────────────────────────────────────────
    builder.Services.AddScoped<AuthService>();
    builder.Services.AddScoped<TasksService>();
    builder.Services.AddScoped<NotesService>();
    builder.Services.AddScoped<AnalyticsService>();
    builder.Services.AddScoped<SubjectsService>();
    builder.Services.AddScoped<SemestersService>();

    // ── JWT Auth ─────────────────────────────────────────────────────────────
    var jwtSettings = builder.Configuration.GetSection("JwtSettings");
    var secret = Environment.GetEnvironmentVariable("JWT_SECRET")
                 ?? jwtSettings["Secret"]
                 ?? throw new InvalidOperationException("JWT secret is not configured.");
    var key = Encoding.UTF8.GetBytes(secret);

    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer           = true,
                ValidateAudience         = true,
                ValidateLifetime         = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer              = jwtSettings["Issuer"],
                ValidAudience            = jwtSettings["Audience"],
                IssuerSigningKey         = new SymmetricSecurityKey(key),
                ClockSkew                = TimeSpan.Zero
            };
        });

    builder.Services.AddAuthorization();

    // ── CORS ─────────────────────────────────────────────────────────────────
    var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
        ?? new[] { "http://localhost:5173" };

    builder.Services.AddCors(options =>
    {
        options.AddDefaultPolicy(policy =>
        {
            policy.WithOrigins(allowedOrigins)
                  .WithHeaders("Authorization", "Content-Type", "Accept")
                  .WithMethods("GET", "POST", "PUT", "DELETE", "OPTIONS");
        });
    });

    // ── Rate Limiting ─────────────────────────────────────────────────────────
    builder.Services.AddRateLimiter(rl =>
    {
        // Auth endpoints: 10 attempts/min per IP
        rl.AddSlidingWindowLimiter("login", opt =>
        {
            opt.PermitLimit          = 10;
            opt.Window               = TimeSpan.FromMinutes(1);
            opt.SegmentsPerWindow    = 4;
            opt.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
            opt.QueueLimit           = 0;
        });

        // General API: 120 req/min per IP
        rl.AddSlidingWindowLimiter("api", opt =>
        {
            opt.PermitLimit          = 120;
            opt.Window               = TimeSpan.FromMinutes(1);
            opt.SegmentsPerWindow    = 4;
            opt.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
            opt.QueueLimit           = 0;
        });

        rl.OnRejected = async (ctx, ct) =>
        {
            ctx.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
            ctx.HttpContext.Response.Headers.RetryAfter = "60";

            // Log rate-limit rejections as security events
            var logger = ctx.HttpContext.RequestServices.GetRequiredService<ILogger<Program>>();
            var ip = ctx.HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            var path = ctx.HttpContext.Request.Path;
            logger.LogWarning(
                "SecurityEvent rate-limit rejection from {IP} on {Path}", ip, path);

            await ctx.HttpContext.Response.WriteAsJsonAsync(
                new { message = "Too many requests. Please try again later." }, ct);
        };
    });

    // ── Controllers ───────────────────────────────────────────────────────────
    builder.Services.AddControllers()
        .AddJsonOptions(opt =>
        {
            opt.JsonSerializerOptions.Converters.Add(
                new System.Text.Json.Serialization.JsonStringEnumConverter());
        });

    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen();

    var app = builder.Build();

    // ── Swagger (dev only) ────────────────────────────────────────────────────
    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI();
    }

    // ── Global Exception Handler ──────────────────────────────────────────────
    app.UseExceptionHandler(errApp =>
    {
        errApp.Run(async ctx =>
        {
            ctx.Response.StatusCode  = StatusCodes.Status500InternalServerError;
            ctx.Response.ContentType = "application/json";

            var feature = ctx.Features.Get<IExceptionHandlerFeature>();
            if (feature is not null)
            {
                var logger = ctx.RequestServices.GetRequiredService<ILogger<Program>>();
                logger.LogError(feature.Error,
                    "Unhandled exception on {Method} {Path}",
                    ctx.Request.Method, ctx.Request.Path);
            }

            await ctx.Response.WriteAsJsonAsync(new { message = "An internal error occurred." });
        });
    });

    // ── Security Headers ──────────────────────────────────────────────────────
    app.Use(async (ctx, next) =>
    {
        var h = ctx.Response.Headers;
        h["X-Content-Type-Options"]            = "nosniff";
        h["X-Frame-Options"]                   = "DENY";
        h["Referrer-Policy"]                   = "strict-origin-when-cross-origin";
        h["X-Permitted-Cross-Domain-Policies"] = "none";
        h["Permissions-Policy"]                = "geolocation=(), microphone=(), camera=()";
        h["Content-Security-Policy"]           =
            "default-src 'self'; " +
            "script-src 'self'; " +
            "style-src 'self' https://fonts.googleapis.com; " +
            "font-src 'self' https://fonts.gstatic.com; " +
            "img-src 'self' data:; " +
            "connect-src 'self'; " +
            "frame-ancestors 'none';";
        // HSTS — only meaningful in production with HTTPS
        if (!app.Environment.IsDevelopment())
            h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
        await next();
    });

    if (!app.Environment.IsDevelopment())
        app.UseHttpsRedirection();

    // ── Serilog HTTP request logging ──────────────────────────────────────────
    app.UseSerilogRequestLogging(opts =>
    {
        // Only log 4xx/5xx as Warning/Error; 2xx/3xx as Debug (less noise)
        opts.GetLevel = (ctx, _, ex) =>
            ex != null || ctx.Response.StatusCode >= 500 ? LogEventLevel.Error :
            ctx.Response.StatusCode >= 400              ? LogEventLevel.Warning :
                                                          LogEventLevel.Debug;

        opts.EnrichDiagnosticContext = (diag, ctx) =>
        {
            diag.Set("RemoteIP", ctx.Connection.RemoteIpAddress?.ToString());
            diag.Set("UserAgent", ctx.Request.Headers.UserAgent.ToString());
        };
    });

    app.UseCors();
    app.UseRateLimiter();
    app.UseAuthentication();
    app.UseAuthorization();

    app.MapControllers().RequireRateLimiting("api");

    app.Run();
}
catch (Exception ex) when (ex is not HostAbortedException)
{
    Log.Fatal(ex, "Application terminated unexpectedly");
}
finally
{
    Log.CloseAndFlush();
}

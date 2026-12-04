using AnindoPortfolio.Services;
using Microsoft.AspNetCore.ResponseCompression;

var builder = WebApplication.CreateBuilder(args);

// MVC: controllers + Razor views
builder.Services.AddControllersWithViews();

// All portfolio content (papers, projects, skills...) lives in one service
builder.Services.AddSingleton<PortfolioService>();

// Smaller downloads: gzip / brotli for HTML, CSS, JS and SVG
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
    options.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(new[] { "image/svg+xml" });
});

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseResponseCompression();

// Serves wwwroot (css, js, CV pdf). Files with a version tag (?v=...)
// are cached by the browser for a year, so repeat visits load instantly.
// Untagged files (like the CV) are cached for one hour only.
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        var versioned = ctx.Context.Request.Query.ContainsKey("v");
        ctx.Context.Response.Headers["Cache-Control"] = versioned
            ? "public, max-age=31536000, immutable"
            : "public, max-age=3600";
    }
});

app.UseRouting();
app.UseAuthorization();

// Friendly URL for the research detail page: /research/heart-disease
app.MapControllerRoute(
    name: "research",
    pattern: "research/{slug}",
    defaults: new { controller = "Home", action = "Research" });

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();

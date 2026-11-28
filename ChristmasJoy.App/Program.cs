using System.IO;
using ChristmasJoy.App.Models;
using Microsoft.AspNetCore;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ChristmasJoy.App
{
  public class Program
    {
        public static void Main(string[] args)
        {
            var host = BuildWebHost(args);
            ApplyMigrations(host);
            host.Run();
        }

        /// <summary>
        /// Applies pending EF migrations (e.g. the IsSecretSanta column) when the app starts.
        /// Kept out of Startup/BuildWebHost on purpose: design-time tools such as `dotnet ef`
        /// build the host too, and must not migrate the database as a side effect.
        /// </summary>
        private static void ApplyMigrations(IWebHost host)
        {
            var appConfig = host.Services.GetRequiredService<IAppConfiguration>();
            using (var db = new ChristmasDbContextFactory().CreateDbContext(appConfig))
            {
                db.Database.Migrate();
            }
        }

        public static IWebHost BuildWebHost(string[] args) =>
            WebHost.CreateDefaultBuilder(args)
                .UseKestrel()
                .UseContentRoot(Directory.GetCurrentDirectory())
                .ConfigureAppConfiguration((builderContext, config) =>
                {
                  IHostingEnvironment env = builderContext.HostingEnvironment;

                  config.AddJsonFile("appsettings.json", optional: false, reloadOnChange: true)
                        .AddJsonFile($"appsettings.{env.EnvironmentName}.json", optional: true, reloadOnChange: true)
                        // must come after the JSON files so environment variables / Azure App Service
                        // settings (e.g. JwtIssuerOptions__SecretKey, AzureAd__ClientId) override them
                        .AddEnvironmentVariables()
                        .AddCommandLine(args);
                })
                .UseIISIntegration()
                .UseStartup<Startup>()
                .Build();
    }
}

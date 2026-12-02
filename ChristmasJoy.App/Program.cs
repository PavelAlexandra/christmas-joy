using System;
using System.IO;
using System.Linq;
using ChristmasJoy.App.Models;
using ChristmasJoy.App.Models.SqLiteModels;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace ChristmasJoy.App
{
    public class Program
    {
        public static void Main(string[] args)
        {
            var host = CreateHostBuilder(args).Build();
            PrepareDatabase(host);
            host.Run();
        }

        /// <summary>
        /// Runs once at startup (not in Startup/CreateHostBuilder, because design-time tools such as
        /// `dotnet ef` build the host too and must not touch the database):
        ///  1. creates the database folder if needed (e.g. /home/data on Azure App Service for Linux),
        ///  2. applies pending EF migrations (e.g. the IsSecretSanta column),
        ///  3. on an empty database, creates the first admin from Bootstrap:AdminEmail so someone can sign in.
        /// </summary>
        private static void PrepareDatabase(IHost host)
        {
            var services = host.Services;
            var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger("Startup");
            var appConfig = services.GetRequiredService<IAppConfiguration>();
            var configuration = services.GetRequiredService<IConfiguration>();

            var dataSource = new SqliteConnectionStringBuilder(appConfig.SqLiteConnectionString).DataSource;
            var folder = Path.GetDirectoryName(Path.GetFullPath(dataSource));
            if (!string.IsNullOrEmpty(folder) && !Directory.Exists(folder))
            {
                Directory.CreateDirectory(folder);
                logger.LogInformation("Created database folder {Folder}", folder);
            }

            using (var db = new ChristmasDbContextFactory().CreateDbContext(appConfig))
            {
                db.Database.Migrate();

                // EF Core creates new SQLite databases in WAL mode. WAL needs shared memory, which doesn't
                // work reliably on network file systems such as /home on Azure App Service for Linux, and it
                // keeps recent writes in a separate -wal file (easy to miss in backups). The classic
                // rollback journal is safe there and keeps everything in the single .db file.
                // The setting is stored in the database file, so this only changes it once.
                db.Database.ExecuteSqlRaw("PRAGMA journal_mode=DELETE;");

                var adminEmail = configuration["Bootstrap:AdminEmail"]?.Trim();
                if (!string.IsNullOrEmpty(adminEmail) && !db.Users.Any())
                {
                    db.Users.Add(new User
                    {
                        Email = adminEmail,
                        UserName = adminEmail.Split('@')[0],
                        IsAdmin = true,
                        IsSecretSanta = false,
                        Age = new Random().Next(100, 200),
                        HashedPassword = null // signs in with Microsoft; no password login until one is set
                    });
                    db.SaveChanges();
                    logger.LogWarning("Empty database: created the first admin user {AdminEmail}", adminEmail);
                }
            }
        }

        // CreateDefaultBuilder loads appsettings.json, appsettings.{Environment}.json, user secrets (Development),
        // then environment variables / Azure App Service settings and command-line args — later sources win,
        // so e.g. JwtIssuerOptions__SecretKey or AzureAd__ClientId set in Azure override appsettings.json.
        public static IHostBuilder CreateHostBuilder(string[] args) =>
            Host.CreateDefaultBuilder(args)
                .ConfigureWebHostDefaults(webBuilder => webBuilder.UseStartup<Startup>());
    }
}

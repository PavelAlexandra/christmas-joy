using ChristmasJoy.App.DbRepositories.Interfaces;
using ChristmasJoy.App.DbRepositories.SqLite;
using ChristmasJoy.App.Helpers;
using ChristmasJoy.App.Models;
using ChristmasJoy.App.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using System;
using System.Net;
using System.Text;

namespace ChristmasJoy.App
{
    public class Startup
    {
        public IConfiguration Configuration { get; }

        public Startup(IConfiguration configuration)
        {
            Configuration = configuration;
        }

        // This method gets called by the runtime. Use this method to add services to the container.
        public void ConfigureServices(IServiceCollection services)
        {
            #region ConfigureAuthentication
            var jwtAppSettingsOptions = Configuration.GetSection("JwtIssuerOptions");

            var SecretKey = jwtAppSettingsOptions["SecretKey"];
            // HS256 needs a key longer than 256 bits with current Microsoft.IdentityModel; shorter keys
            // fail on every request. Fail fast at startup with a clear message instead.
            if (string.IsNullOrEmpty(SecretKey) || Encoding.ASCII.GetByteCount(SecretKey) <= 32)
            {
                throw new InvalidOperationException(
                    "JwtIssuerOptions:SecretKey must be longer than 32 characters (use a long random value, e.g. 64 hex characters). " +
                    "In Azure set it as the App Service setting JwtIssuerOptions__SecretKey.");
            }
            var signingKey = new SymmetricSecurityKey(Encoding.ASCII.GetBytes(SecretKey));

            var tokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = jwtAppSettingsOptions[nameof(JwtIssuerOptions.Issuer)],

                ValidateAudience = true,
                ValidAudience = jwtAppSettingsOptions[nameof(JwtIssuerOptions.Audience)],

                ValidateIssuerSigningKey = true,
                IssuerSigningKey = signingKey,

                RequireExpirationTime = false,
                ValidateLifetime = false,
                ClockSkew = TimeSpan.Zero
            };

            services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = tokenValidationParameters;
            });

            // api user claim policy
            services.AddAuthorization(options =>
            {
                options.AddPolicy(Constants.GenericApiPolicy, policy => policy.RequireRole(Constants.GenericRole));
                options.AddPolicy(Constants.AdminApiPolicy, policy => policy.RequireRole(Constants.AdminRole));
            });
            #endregion

            #region ConfigureDI
            services.AddSingleton(new JwtIssuerOptions()
            {
                Issuer = jwtAppSettingsOptions[nameof(JwtIssuerOptions.Issuer)],
                Audience = jwtAppSettingsOptions[nameof(JwtIssuerOptions.Audience)],
                SigningCredentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256)
            });

            var azureAdOptions = new AzureAdOptions();
            Configuration.GetSection("AzureAd").Bind(azureAdOptions);
            services.AddSingleton(azureAdOptions);
            services.AddSingleton<IMicrosoftTokenValidator, MicrosoftTokenValidator>();

            var appConfig = new AppConfiguration(Configuration);
            services.AddSingleton<IAppConfiguration>(appConfig);

            services.AddScoped<ISignInService, SignInService>();
            services.AddScoped<IChristmasStatusService, ChristmasStatusService>();
            services.AddScoped<IIdentityResolver, IdentityResolver>();
            ConfigureDatabaseRepositories(services);
            services.AddScoped<IUserService, UserService>();
            #endregion

            #region EnableCors
            services.AddCors(o => o.AddPolicy("MyPolicy", builder =>
            {
                builder.AllowAnyOrigin()
                       .AllowAnyMethod()
                       .AllowAnyHeader();
            }));
            #endregion

            // Newtonsoft keeps the JSON contract identical to the previous version
            // ([JsonProperty] names, lenient number parsing), so the Angular app needs no changes.
            services.AddControllers().AddNewtonsoftJson();
        }

        // This method gets called by the runtime. Use this method to configure the HTTP request pipeline.
        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            app.UseExceptionHandler(builder =>
            {
                builder.Run(async context =>
                {
                    context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
                    context.Response.Headers["Access-Control-Allow-Origin"] = "*";

                    var error = context.Features.Get<IExceptionHandlerFeature>();
                    if (error != null)
                    {
                        context.Response.AddApplicationError(error.Error.Message);
                        await context.Response.WriteAsync(error.Error.Message).ConfigureAwait(false);
                    }
                });
            });

            // serve the Angular app (index.html) from /wwwroot
            app.UseDefaultFiles();
            app.UseStaticFiles();

            app.UseRouting();
            app.UseCors("MyPolicy");
            app.UseAuthentication();
            app.UseAuthorization();

            app.UseEndpoints(endpoints =>
            {
                // API: attribute-routed controllers under /api/...
                endpoints.MapControllers();

                // Angular deep links (/profile/3, /people, ...) get index.html so the app can route them;
                // unknown /api/... paths still return a real 404.
                endpoints.MapFallbackToFile("{*path:regex(^(?!api/).*$)}", "index.html");
            });
        }

        private void ConfigureDatabaseRepositories(IServiceCollection services)
        {
            services.AddScoped<ChristmasDbContextFactory, ChristmasDbContextFactory>();
            services.AddScoped<IUserRepository, SqLiteUserRepository>();
            services.AddScoped<IWishListRepository, SqLiteWishListRepository>();
            services.AddScoped<ISecretSantasRepository, SqLiteSecretSantasRepository>();
            services.AddScoped<ICommentsRepository, SqlLiteCommentsRepository>();
        }
    }
}

using ChristmasJoy.App.Models;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;

namespace ChristmasJoy.App.Services
{
  public interface IMicrosoftTokenValidator
  {
    /// <summary>
    /// Validates a Microsoft-issued ID token (signature, issuer = our tenant, audience = our app,
    /// lifetime) and returns the signed-in user's email, or throws SecurityTokenException.
    /// </summary>
    Task<string> GetValidatedEmailAsync(string idToken);
  }

  public class MicrosoftTokenValidator : IMicrosoftTokenValidator
  {
    private readonly AzureAdOptions _options;
    private readonly ConfigurationManager<OpenIdConnectConfiguration> _configManager;

    public MicrosoftTokenValidator(AzureAdOptions options)
    {
      _options = options;
      if (options.IsConfigured)
      {
        // Downloads and caches Microsoft's signing keys; refreshed automatically.
        _configManager = new ConfigurationManager<OpenIdConnectConfiguration>(
          $"{options.Authority}/.well-known/openid-configuration",
          new OpenIdConnectConfigurationRetriever(),
          new HttpDocumentRetriever());
      }
    }

    public async Task<string> GetValidatedEmailAsync(string idToken)
    {
      if (!_options.IsConfigured)
      {
        throw new InvalidOperationException("Microsoft sign-in is not configured on the server (AzureAd section).");
      }

      ClaimsPrincipal principal;
      try
      {
        principal = await ValidateAsync(idToken);
      }
      catch (SecurityTokenSignatureKeyNotFoundException)
      {
        // Microsoft rotated its keys since we cached them: refresh once and retry.
        _configManager.RequestRefresh();
        principal = await ValidateAsync(idToken);
      }

      var email = new[] { "email", "preferred_username", "upn" }
        .Select(type => principal.FindFirst(type)?.Value)
        .FirstOrDefault(value => !string.IsNullOrWhiteSpace(value) && value.Contains("@"));

      if (email == null)
      {
        throw new SecurityTokenException("The Microsoft account has no email address.");
      }

      return email.Trim();
    }

    private async Task<ClaimsPrincipal> ValidateAsync(string idToken)
    {
      var config = await _configManager.GetConfigurationAsync(CancellationToken.None);

      var parameters = new TokenValidationParameters
      {
        ValidateIssuer = true,
        ValidIssuer = _options.Authority,
        ValidateAudience = true,
        ValidAudience = _options.ClientId,
        ValidateIssuerSigningKey = true,
        IssuerSigningKeys = config.SigningKeys,
        ValidateLifetime = true,
        RequireExpirationTime = true,
        ClockSkew = TimeSpan.FromMinutes(5)
      };

      var handler = new JwtSecurityTokenHandler();
      handler.InboundClaimTypeMap.Clear(); // keep Microsoft's claim names ("email", "preferred_username")
      return handler.ValidateToken(idToken, parameters, out _);
    }
  }
}

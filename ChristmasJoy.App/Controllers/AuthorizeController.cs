using ChristmasJoy.App.DbRepositories.Interfaces;
using ChristmasJoy.App.Helpers;
using ChristmasJoy.App.Models;
using ChristmasJoy.App.Services;
using ChristmasJoy.App.ViewModels;

using Microsoft.AspNetCore.Cors;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Threading.Tasks;

namespace ChristmasJoy.App.Controllers
{
  [Route("api/[controller]")]
  [EnableCors("MyPolicy")]
  public class AuthorizeController : Controller
  {
    ISignInService _signInService;
    IUserRepository _userRepository;
    IIdentityResolver _identityResolver;
    JwtIssuerOptions _jwtOptions;
    IMicrosoftTokenValidator _microsoftTokenValidator;

    public AuthorizeController(JwtIssuerOptions jwtOptions,
      ISignInService signInService,
      IIdentityResolver identityResolver,
      IUserRepository userRepository,
      IMicrosoftTokenValidator microsoftTokenValidator)
    {
      _signInService = signInService;
      _userRepository = userRepository;
      _identityResolver = identityResolver;
      _jwtOptions = jwtOptions;
      _microsoftTokenValidator = microsoftTokenValidator;
    }
    
    public IActionResult Post([FromBody]LoginViewModel model)
    {
      try
      {
        if (!ModelState.IsValid)
        {
          return BadRequest(ModelState);
        }
        var hashedPass = _signInService.GetHashedPassword(model.Password);

        var user =  _userRepository.GetUser(model.Email);
        
        if (user == null)
        {
          return BadRequest(Errors.AddErrorToModelState("login_failure", "Invalid email or password.", ModelState));
        }

        var passwordCheck = _signInService.CheckLoginInPassword(model.Password, user.HashedPassword);
        if (!passwordCheck)
        {
          return BadRequest(Errors.AddErrorToModelState("login_failure", "Invalid email or password.", ModelState));
        }

        return CreateTokenResponse(user);
      }
      catch (Exception ex)
      {
        return BadRequest(Errors.AddErrorToModelState("application_error", ex.Message, ModelState));
      }
    }

    /// <summary>
    /// Sign in with Microsoft: exchanges a Microsoft ID token for this app's own token.
    /// Only people whose email is in the Users table (the allowed list) get in.
    /// Errors are 400s on purpose: the SPA reloads the page on 401/403.
    /// </summary>
    [HttpPost("microsoft")]
    public async Task<IActionResult> MicrosoftLogin([FromBody] MicrosoftLoginViewModel model)
    {
      if (model == null || string.IsNullOrWhiteSpace(model.IdToken))
      {
        return BadRequest(Errors.AddErrorToModelState("login_failure", "Missing Microsoft sign-in token.", ModelState));
      }

      string email;
      try
      {
        email = await _microsoftTokenValidator.GetValidatedEmailAsync(model.IdToken);
      }
      catch (InvalidOperationException ex)
      {
        return BadRequest(Errors.AddErrorToModelState("login_failure", ex.Message, ModelState));
      }
      catch (Exception ex) when (ex is SecurityTokenException || ex is ArgumentException)
      {
        return BadRequest(Errors.AddErrorToModelState("login_failure", "Your Microsoft sign-in could not be verified. Please try again.", ModelState));
      }

      var user = _userRepository.FindUserByEmailIgnoreCase(email);
      if (user == null)
      {
        return BadRequest(Errors.AddErrorToModelState("login_failure",
          $"{email} is not on the Secret Santa list. Ask the organiser to add you.", ModelState));
      }

      return CreateTokenResponse(user);
    }

    private IActionResult CreateTokenResponse(Models.Dtos.UserViewModel user)
    {
        var claims = _identityResolver.GetIdentityCaims(user);
        var now = DateTime.UtcNow;

        var jwt = new JwtSecurityToken(
            issuer: _jwtOptions.Issuer,
            audience: _jwtOptions.Audience,
            claims: claims,
            notBefore: now,
            expires: now.Add(_jwtOptions.ValidFor),
            signingCredentials: _jwtOptions.SigningCredentials);

        var encodedJwt = new JwtSecurityTokenHandler().WriteToken(jwt);

        var response = new
        {
          access_token = encodedJwt,
          expires_in = (int)_jwtOptions.ValidFor.TotalSeconds,
          admin = user.IsAdmin,
          username = user.UserName,
          id = user.Id
        };

        var json = JsonConvert.SerializeObject(response);
        return new OkObjectResult(json);
    }
  }
}

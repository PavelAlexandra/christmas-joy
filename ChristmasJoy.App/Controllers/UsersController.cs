using ChristmasJoy.App.DbRepositories.Interfaces;
using ChristmasJoy.App.Helpers;
using ChristmasJoy.App.Models;
using ChristmasJoy.App.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace ChristmasJoy.App.Controllers
{
  [Route("api/[controller]")]
  [Authorize(Roles = "Generic, Admin")]
  [EnableCors("MyPolicy")]
  public class UsersController : Controller
  {
    private readonly ISecretSantasRepository _santasRepo;
    private readonly IChristmasStatusService _statusService;
    private readonly IUserRepository _userRepo;
    private readonly IWishListRepository _wishListRepo;
    private readonly ICommentsRepository _commentsRepo;
    
    // static: controllers are created per request, so an instance lock would never be shared
    private static readonly SemaphoreSlim _semaphore = new SemaphoreSlim(1, 1);
    private static readonly Random _random = new Random();

    public UsersController(ISecretSantasRepository santasRepository,
      IUserRepository userRepository,
      IWishListRepository wishListRepo,
      ICommentsRepository commentsRepo,
      IChristmasStatusService statusService)
    {
      _santasRepo = santasRepository;
      _userRepo = userRepository;
      _wishListRepo = wishListRepo;
      _commentsRepo = commentsRepo;
      _statusService = statusService;
    }

    // GET: api/getSantaReceiver
    [HttpGet("getReceiver/{secretSantaId}")]
    public async Task<IActionResult> GetMySecretReceiver(int secretSantaId)
    {
      try
      {
        var user = _userRepo.GetUser(secretSantaId);
        if (user == null)
        {
          return BadRequest(Errors.AddErrorToModelState("user_id", "Invalid user id.", ModelState));
        }
        if(user.SecretSantaForId != null)
        {
          return BadRequest(Errors.AddErrorToModelState("user_id", "User already is a secret santa.", ModelState));
        }
        if (!user.IsSecretSanta)
        {
          return BadRequest(Errors.AddErrorToModelState("user_id", "You're not taking part in this year's Secret Santa.", ModelState));
        }

        await _semaphore.WaitAsync();
        try
        {
          var availableReceivers = _santasRepo.GetAvailableReceivers(secretSantaId);
          if (availableReceivers.Count == 0)
          {
            return BadRequest(Errors.AddErrorToModelState("user_id", "There is no one left to draw.", ModelState));
          }

          // Next(n) returns 0..n-1, so every available receiver can be drawn
          // (the old Next(1, n) could never pick the last one)
          var receiver = availableReceivers[_random.Next(availableReceivers.Count)];

          var secretName = await _santasRepo.SetSecretSantaAsync(receiver.ReceiverUserId, secretSantaId);
          
          return Ok(new {
            receiverId = receiver.ReceiverUserId,
            receiverName = secretName
          });
        }
          finally
        {
          _semaphore.Release();

        }
      }
      catch (Exception ex)
      {
        var result = Newtonsoft.Json.JsonConvert.SerializeObject(new { error = ex.Message });
        Response.ContentType = "application/json";
        Response.StatusCode = (int)System.Net.HttpStatusCode.InternalServerError;
        return new JsonResult(result);
      }
    }

    [HttpGet("getUserData/{userId}")]
    public async Task<IActionResult> GetUserData(int userId)
    {
      try
      {
        var user = _userRepo.GetUser(userId);
        if (user == null)
        {
          return BadRequest(Errors.AddErrorToModelState("user_id", $"No user found for id {userId}", ModelState));
        }

        var wishlist = _wishListRepo.GetWishList(user.Id);
        var userStatus = await _statusService.GetUserStatusAsync(user.Id, user.UserName);

        var userData = new UserData
        {
          UserInfo = user,
          WishList = wishlist,
          Status = userStatus
        };

        return Ok(userData);
      }
      catch (Exception ex)
      {
        var result = Newtonsoft.Json.JsonConvert.SerializeObject(new { error = ex.Message });
        Response.ContentType = "application/json";
        Response.StatusCode = (int)System.Net.HttpStatusCode.InternalServerError;
        return new JsonResult(result);
      }
    }

    [HttpGet("getMap")]
    public async Task<IActionResult> GetUsersMap()
    {
      try
      {
        var usersMap = new Dictionary<int, UserStatus>();
  
        var users = _userRepo.GetVisibleUsers();
        if (users != null)
        {
          foreach (var user in users)
          {
            var userStatus = await _statusService.GetUserStatusAsync(user.Id, user.UserName);
            usersMap.Add(user.Id, userStatus);
          }
        }
        return Ok(new { data = usersMap });
      }
      catch (Exception ex)
      {
        var result = Newtonsoft.Json.JsonConvert.SerializeObject(new { error = ex.Message });
        Response.ContentType = "application/json";
        Response.StatusCode = (int)System.Net.HttpStatusCode.InternalServerError;
        return new JsonResult(result);
      }
    }

    [HttpGet("getStatuses")]
    public async Task<IActionResult> GetUserStatuses()
    {
      try
      {
        var users = _userRepo.GetVisibleUsers();
        var userStatuses = new List<UserStatus>();
        foreach(var user in users)
        {
          var userStatus = await _statusService.GetUserStatusAsync(user.Id, user.UserName);
          userStatuses.Add(userStatus);
        }
        userStatuses = userStatuses.OrderByDescending(x => x.Points).ThenBy(x => x.UserName).ToList();

        return Ok(new { data = userStatuses });
      }
      catch (Exception ex)
      {
        var result = Newtonsoft.Json.JsonConvert.SerializeObject(new { error = ex.Message });
        Response.ContentType = "application/json";
        Response.StatusCode = (int)System.Net.HttpStatusCode.InternalServerError;
        return new JsonResult(result);
      }
    }
  }
}

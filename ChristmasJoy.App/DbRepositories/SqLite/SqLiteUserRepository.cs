using AutoMapper;
using ChristmasJoy.App.DbRepositories.Interfaces;
using ChristmasJoy.App.Models;
using ChristmasJoy.App.Models.Dtos;
using ChristmasJoy.App.Models.SqLiteModels;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace ChristmasJoy.App.DbRepositories.SqLite
{
  public class SqLiteUserRepository : IUserRepository
  {
    private readonly IMapper _mapper;
    private readonly IAppConfiguration _appConfig;
    private readonly ChristmasDbContextFactory dbContextFactory;

    public SqLiteUserRepository(
      IMapper mapper,
      IAppConfiguration appConfig,
      ChristmasDbContextFactory contextFactory
      )
    {
      _mapper = mapper;
      _appConfig = appConfig;
      dbContextFactory = contextFactory;
    }

    public async Task AddUserAsync(UserViewModel item)
    {
      var dbUser = _mapper.Map<UserViewModel, User>(item);
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        db.Users.Add(dbUser);
        await db.SaveChangesAsync();
      }
    }

    public async Task DeleteUserAsync(UserViewModel user)
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var dbUser = await db.Users.FindAsync(user.Id);
        if(dbUser == null)
        {
          throw new KeyNotFoundException();
        }

        db.Users.Remove(dbUser);

        await db.SaveChangesAsync();
      }
    }

    public List<UserViewModel> GetVisibleUsers()
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        return db.Users
          .Where(u => !u.IsAdmin || u.IsSecretSanta)
          .Select(user => _mapper.Map<User, UserViewModel>(user))
          .ToList();
      }
    }

    public List<UserViewModel> GetAllUsers()
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var pickedIds = new HashSet<int>(db.SecretSantas
          .Where(s => s.SantaUserId != null)
          .Select(s => s.ReceiverUserId)
          .ToList());

        var users = db.Users.ToList().Select(user => _mapper.Map<User, UserViewModel>(user)).ToList();
        foreach (var user in users)
        {
          user.IsPicked = pickedIds.Contains(user.Id);
        }
        return users;
      }
    }

    public UserViewModel FindUserByEmailIgnoreCase(string email)
    {
      if (string.IsNullOrWhiteSpace(email))
      {
        return null;
      }

      var normalized = email.Trim().ToLower();
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var user = db.Users.Where(u => u.Email != null && u.Email.Trim().ToLower() == normalized).FirstOrDefault();
        return user == null ? null : _mapper.Map<User, UserViewModel>(user);
      }
    }

    public UserViewModel GetUser(string email)
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var user = db.Users.Where(u => u.Email == email).FirstOrDefault();
        if(user == null)
        {
          return null;
        }

        return _mapper.Map<User, UserViewModel>(user);
      }
    }

    public UserViewModel GetUser(int id)
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var user = db.Users.Where(u => u.Id == id).FirstOrDefault();
        if (user == null)
        {
          throw new KeyNotFoundException($"User with id '{id}' was not found.");
        }

        return _mapper.Map<User, UserViewModel>(user);
      }
    }

    public int LastCustomId()
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var maxId = db.Users.Max(u => u.Id);
        return maxId;
      }
    }

    /// <summary>Updates the fields an admin can edit: user name, email and the Secret Santa flag.</summary>
    public async Task UpdateUserAsync(UserViewModel item)
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var user = await db.Users.FindAsync(item.Id);
        if (user == null)
        {
          throw new KeyNotFoundException($"User with id '{item.Id}' was not found.");
        }
        // (previously this reassigned a local variable, so admin edits were never saved)
        user.UserName = item.UserName;
        user.Email = item.Email;
        user.IsSecretSanta = item.IsSecretSanta;
        await db.SaveChangesAsync();
      }
    }
  }
}

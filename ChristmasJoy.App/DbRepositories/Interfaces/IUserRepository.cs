using ChristmasJoy.App.Models;
using ChristmasJoy.App.Models.Dtos;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace ChristmasJoy.App.DbRepositories.Interfaces
{
  public interface IUserRepository
  {
    /// <summary>Users shown in the app's lists: everyone except admins who don't take part in Secret Santa.</summary>
    List<UserViewModel> GetVisibleUsers();

    /// <summary>Every user, for the admin "Manage users" page, with IsPicked filled in.</summary>
    List<UserViewModel> GetAllUsers();

    UserViewModel GetUser(string email);

    /// <summary>Case-insensitive email lookup (used for Microsoft sign-in).</summary>
    UserViewModel FindUserByEmailIgnoreCase(string email);

    UserViewModel GetUser(int customId);

    Task AddUserAsync(UserViewModel item);

    Task UpdateUserAsync(UserViewModel item);

    Task DeleteUserAsync(UserViewModel user);

    int LastCustomId();
  }
}

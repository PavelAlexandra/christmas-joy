using ChristmasJoy.App.Models;
using ChristmasJoy.App.Models.Dtos;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace ChristmasJoy.App.DbRepositories.Interfaces
{
  public interface ISecretSantasRepository
  {
    Task AddUserAsync(int receiverId);

    /// <summary>Makes sure the user has a receiver entry in the draw (admins don't get one when added).</summary>
    Task EnsureReceiverAsync(int receiverId);

    /// <summary>True if someone already drew this user.</summary>
    bool IsPicked(int receiverId);
    Task<string> SetSecretSantaAsync(int receiverId, int santaUserId);
    int? GetSantaReceiverId(int santaUserId);
    List<SecretSantaViewModel> GetAvailableReceivers(int secretSantaId);
  }
}

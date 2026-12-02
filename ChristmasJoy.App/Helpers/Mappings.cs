using ChristmasJoy.App.Models.Dtos;
using ChristmasJoy.App.Models.SqLiteModels;

namespace ChristmasJoy.App.Helpers
{
  /// <summary>
  /// Entity &lt;-&gt; DTO copies. Replaces AutoMapper (v15+ requires a commercial licence,
  /// and these are simple one-to-one copies).
  /// </summary>
  public static class Mappings
  {
    // ---------- users ----------

    public static UserViewModel ToViewModel(this User user) => new UserViewModel
    {
      Id = user.Id,
      Email = user.Email,
      UserName = user.UserName,
      IsAdmin = user.IsAdmin,
      IsSecretSanta = user.IsSecretSanta,
      HashedPassword = user.HashedPassword,
      Age = user.Age,
      SecretSantaForId = user.SecretSantaForId,
      SecretSantaFor = user.SecretSantaFor
      // IsPicked is computed, not stored on the user
    };

    public static User ToEntity(this UserViewModel model) => new User
    {
      Id = model.Id,
      Email = model.Email,
      UserName = model.UserName,
      IsAdmin = model.IsAdmin,
      IsSecretSanta = model.IsSecretSanta,
      HashedPassword = model.HashedPassword,
      Age = model.Age,
      SecretSantaForId = model.SecretSantaForId,
      SecretSantaFor = model.SecretSantaFor
    };

    // ---------- comments (Likes are filled in separately) ----------

    public static CommentViewModel ToViewModel(this Comment comment) => new CommentViewModel
    {
      Id = comment.Id,
      FromUserId = comment.FromUserId,
      Content = comment.Content,
      ToUserId = comment.ToUserId,
      CommentDate = comment.CommentDate,
      IsAnonymous = comment.IsAnonymous,
      IsPrivate = comment.IsPrivate
    };

    public static Comment ToEntity(this CommentViewModel model) => new Comment
    {
      Id = model.Id,
      FromUserId = model.FromUserId,
      Content = model.Content,
      ToUserId = model.ToUserId,
      CommentDate = model.CommentDate,
      IsAnonymous = model.IsAnonymous,
      IsPrivate = model.IsPrivate
    };

    // ---------- wishlist ----------

    public static WishListItemViewModel ToViewModel(this WishListItem item) => new WishListItemViewModel
    {
      Id = item.Id,
      UserId = item.UserId,
      Item = item.Item
    };

    public static WishListItem ToEntity(this WishListItemViewModel model) => new WishListItem
    {
      Id = model.Id,
      UserId = model.UserId,
      Item = model.Item
    };

    // ---------- secret santa ----------

    public static SecretSantaViewModel ToViewModel(this SecretSanta santa) => new SecretSantaViewModel
    {
      Id = santa.Id,
      ReceiverUserId = santa.ReceiverUserId,
      SantaUserId = santa.SantaUserId
    };
  }
}

using ChristmasJoy.App.DbRepositories.Interfaces;
using ChristmasJoy.App.Helpers;
using ChristmasJoy.App.Models;
using ChristmasJoy.App.Models.Dtos;
using ChristmasJoy.App.Models.SqLiteModels;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace ChristmasJoy.App.DbRepositories.SqLite
{
  public class SqLiteWishListRepository : IWishListRepository
  {
    private readonly IAppConfiguration _appConfig;
    private readonly ChristmasDbContextFactory dbContextFactory;

    public SqLiteWishListRepository(
      IAppConfiguration appConfig,
      ChristmasDbContextFactory contextFactory
      )
    {
      _appConfig = appConfig;
      dbContextFactory = contextFactory;
    }

    public async Task<int> AddWishItemAsync(WishListItemViewModel item)
    {
      var dbWishList = item.ToEntity();
      using(var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        db.WishListItems.Add(dbWishList);
        await db.SaveChangesAsync();
        // EF fills in the generated key on save; SaveChangesAsync itself returns the row count
        return dbWishList.Id;
      }
    }

    public async Task DeleteWishItemAsync(WishListItemViewModel item)
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var dbItem = await db.WishListItems.FindAsync(item.Id);
        if (dbItem == null)
        {
          throw new KeyNotFoundException($"Wish list item with id {item.Id} was not found.");
        }

        db.WishListItems.Remove(dbItem);
        await db.SaveChangesAsync();
      }
    }

    public List<WishListItemViewModel> GetWishList(int userId)
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var items = db.WishListItems.Where(w => w.UserId == userId)
          .Select(i => i.ToViewModel())
          .ToList();

        return items;
      }
    }

    public async Task UpdateWishItemAsync(WishListItemViewModel item)
    {
      using (var db = dbContextFactory.CreateDbContext(_appConfig))
      {
        var dbItem = await db.WishListItems.FindAsync(item.Id);
        if (dbItem == null)
        {
          throw new KeyNotFoundException($"Wish list item with id {item.Id} was not found.");
        }

        dbItem.Item = item.Item;
        await db.SaveChangesAsync();
      }
    }
  }
}

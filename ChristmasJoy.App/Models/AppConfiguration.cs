using Microsoft.Extensions.Configuration;

namespace ChristmasJoy.App.Models
{
  public interface IAppConfiguration
  {
    string SqLiteConnectionString { get; set; }
  }

  public class AppConfiguration : IAppConfiguration
  {
    public AppConfiguration(IConfiguration configuration)
    {
      SqLiteConnectionString = configuration.GetSection("SqLite:ConnectionString").Value;
    }

    public string SqLiteConnectionString { get; set; }
  }
}

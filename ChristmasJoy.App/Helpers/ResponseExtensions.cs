using System.Linq;
using Microsoft.AspNetCore.Http;

namespace ChristmasJoy.App.Helpers
{
  public static class ResponseExtensions
  {
    public static void AddApplicationError(this HttpResponse response, string message)
    {
      // header values can't contain line breaks or non-ASCII characters (Kestrel rejects them)
      var safe = new string((message ?? string.Empty)
        .Replace("\r", " ").Replace("\n", " ")
        .ToCharArray()
        .Select(c => c >= 32 && c < 127 ? c : '?')
        .ToArray());
      response.Headers["Application-Error"] = safe;
      //CORS
      response.Headers["Access-Control-Expose-Headers"] = "Application-Error";
    }
  }
}

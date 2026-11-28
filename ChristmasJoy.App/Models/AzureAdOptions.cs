namespace ChristmasJoy.App.Models
{
  /// <summary>
  /// Microsoft Entra ID (Azure AD) app registration used for "Sign in with Microsoft".
  /// Bound from the "AzureAd" section of appsettings.{Environment}.json or
  /// environment variables (AzureAd__TenantId, AzureAd__ClientId).
  /// </summary>
  public class AzureAdOptions
  {
    public string Instance { get; set; } = "https://login.microsoftonline.com/";

    /// <summary>Directory (tenant) ID of the app registration.</summary>
    public string TenantId { get; set; }

    /// <summary>Application (client) ID of the app registration.</summary>
    public string ClientId { get; set; }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(TenantId) && !string.IsNullOrWhiteSpace(ClientId);

    public string Authority => $"{Instance.TrimEnd('/')}/{TenantId}/v2.0";
  }
}

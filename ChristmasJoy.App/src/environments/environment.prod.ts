// Production settings — used by `ng build` (production is the default configuration).
// In production the ASP.NET backend serves this app, so the API is on the same address: relative URLs
// work for any host name (azurewebsites.net or a custom domain) without rebuilding.

export const environment = {
  production: true,
  baseUrl: "/api",
  baseHref: "/",

  /** "Sign in with Microsoft" — Entra ID app registration. Client and tenant IDs are public identifiers, not secrets. */
  msal: {
    clientId: "5bc9a342-410d-4e01-95b1-b6bdfacc87c9",
    tenantId: "5f6b78a9-0c9d-4c51-8e50-423dabb79c0f",
    // Empty = the app's own address (window.location.origin + "/"), e.g. https://<app>.azurewebsites.net/
    // That exact URL must be added as a "Single-page application" redirect URI in the Entra app registration.
    redirectUri: ""
  }
};

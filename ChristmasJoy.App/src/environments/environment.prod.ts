// Production settings — used by `ng build` (production is the default configuration).

export const environment = {
  production: true,
  // TODO: production address not decided yet; these still point at localhost.
  baseUrl: "http://localhost:52930/api",
  baseHref: "http://localhost:52930/",

  /** "Sign in with Microsoft" — Entra ID app registration. Client and tenant IDs are public identifiers, not secrets. */
  msal: {
    clientId: "5bc9a342-410d-4e01-95b1-b6bdfacc87c9",
    tenantId: "5f6b78a9-0c9d-4c51-8e50-423dabb79c0f",
    // TODO: set to the production address, e.g. "https://your-app.azurewebsites.net/",
    // and add the same URL as a Single-page application redirect URI in the app registration.
    // Left empty, the app uses its own address (window.location.origin + "/").
    redirectUri: ""
  }
};

// Development settings (`ng serve`, `ng build --configuration development`).
// Production builds swap this file for environment.prod.ts (see fileReplacements in angular.json).

export const environment = {
  production: false,
  baseUrl: "http://localhost:52930/api",
  baseHref: "http://localhost:4200/",

  /** "Sign in with Microsoft" — Entra ID app registration. Client and tenant IDs are public identifiers, not secrets. */
  msal: {
    clientId: "5bc9a342-410d-4e01-95b1-b6bdfacc87c9",
    tenantId: "5f6b78a9-0c9d-4c51-8e50-423dabb79c0f",
    // must be registered under Authentication > Single-page application in the app registration
    redirectUri: "http://localhost:4200/"
  }
};

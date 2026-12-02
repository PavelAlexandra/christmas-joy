# Deploying Secret Santa Trend to Azure

The app is one ASP.NET Core (.NET 10) web app that also serves the Angular frontend, with a SQLite database file. It runs on **Azure App Service, Basic B1, Linux** — about **13 USD/month**, billed by the hour.

| Piece | Where it lives in production |
|---|---|
| App (API + Angular) | `/home/site/wwwroot` — replaced on every deploy |
| Database | `/home/data/christmas-trend.db` — persistent, **never touched by deploys** |
| Secrets & settings | App Service → *Environment variables* (override `appsettings.json`) |

## Prerequisites (once)

- An Azure subscription where you can create resources.
- Tools: **Azure CLI** (`winget install -e --id Microsoft.AzureCLI`), **Node.js 22+**, **.NET 10 SDK**.
- Open a new terminal and sign in: `az login`

## 1. Create the Azure resources (once)

Pick an app name — it must be globally unique and becomes `https://<name>.azurewebsites.net`.

```powershell
./deploy/provision-azure.ps1 -AppName <name> -AdminEmail <your-work-email>
```

If it fails with **"Operation cannot be completed without additional quota … B1 App Service instances: 0"**, your subscription has no B1 quota in that region. Options, quickest first:

1. Another region: add `-Location northeurope` (or `swedencentral`, `germanywestcentral`, `francecentral`).
2. Request quota: [Azure portal → Quotas](https://aka.ms/azure-quota) → provider **App Service** → B1 → new limit **1**. Usually approved within minutes to a few hours.
3. Free tier for now: add `-Sku F1`. No cost, but 60 CPU-minutes/day, the site sleeps when idle (slow first visit) and there's no SLA — fine for a trial, tight for the real event. Upgrade later in the portal (*Scale up*) without redeploying.

This creates the resource group `rg-secret-santa` (West Europe; change with `-Location`), a B1 Linux plan and the web app, and sets:

- `ASPNETCORE_ENVIRONMENT=Production`
- `JwtIssuerOptions__SecretKey` — a random 64-character signing key (generated, never printed)
- `Bootstrap__AdminEmail` — the first admin (see step 4)
- HTTPS only, TLS 1.2+, Always On, FTP disabled

## 2. Allow Microsoft sign-in from the new address (once)

[Entra admin center](https://entra.microsoft.com) → **App registrations** → *Secret Santa app* → **Authentication** → **Single-page application** → add the redirect URI:

```
https://<name>.azurewebsites.net/
```

(exactly, including the trailing `/`). Without this, Microsoft shows error **AADSTS50011** (redirect URI mismatch).

No code change is needed: the production build calls the API on its own address and uses its own address as the Microsoft redirect.

## 3. Deploy

```powershell
./deploy/publish.ps1 -AppName <name>
```

It builds the Angular app, publishes the backend, zips both into `artifacts/christmas-joy.zip` and deploys it. Run the same command for every update. `-SkipDeploy` only builds the package.

On startup the app creates `/home/data` if needed, applies database migrations, and keeps the database in a mode that's safe on App Service storage.

## 4. First sign-in and data

Choose one:

- **Start fresh.** The database starts empty; the app creates the admin from `Bootstrap__AdminEmail` (no password — sign in with **Sign in with Microsoft**). Then **Admin → Import users** with your CSV (`UserName,Email` columns). Everyone imported can sign in with Microsoft; the password you type in the import screen is only for the optional password login at `/login`.
- **Bring the existing database.** Upload it (do this before people start using the site):

  ```powershell
  ./deploy/database.ps1 -AppName <name> -Action Upload -File ./ChristmasJoy.App/AppData/christmas-trend.db
  ```

  The app restarts and migrates the uploaded copy. If the script can't reach the server, use the Azure portal: web app → **Advanced Tools (Kudu)** → **File Manager** → upload to `/home/data/`, then **Restart** the app.

## 5. Backups

```powershell
./deploy/database.ps1 -AppName <name> -Action Download     # saves artifacts/christmas-trend-<date>.db
```

Take one before each deploy during the season and once the event is over. Restore with `-Action Upload`.

## 6. End of season (save money)

The plan costs money as long as it exists, even if nobody uses the site. When the event is over:

1. Download a backup (step 5).
2. Delete everything: `az group delete --name rg-secret-santa`
3. Next year: steps 1–4 again, uploading last year's backup if you want to keep history.

A December-only run costs roughly **13 USD in total**.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Site shows an error right after deploy | See the log: `az webapp log tail --name <name> --resource-group rg-secret-santa`. A message about `JwtIssuerOptions:SecretKey` means the setting is missing — re-run step 1 or add it under *Environment variables*. |
| Microsoft sign-in fails with AADSTS50011 | The redirect URI from step 2 is missing or different (http vs https, trailing `/`). |
| "<email> is not on the Secret Santa list" | That email isn't in the Users table. Import or add the person in **Admin → Manage users**. |
| Nobody can sign in on a fresh install | `Bootstrap__AdminEmail` wasn't set when the database was first created. Set it, delete `/home/data/christmas-trend.db` via Kudu, restart. |
| Changing a setting | Portal → web app → **Settings → Environment variables**; saving restarts the app. Use `__` (double underscore) for nested keys, e.g. `AzureAd__ClientId`. |

## Notes

- **One instance only.** SQLite is a single file; don't scale the app out to more than one instance.
- **Custom domain** (optional): add it under *Custom domains* with a free managed certificate, then add `https://<your-domain>/` as another redirect URI (step 2).

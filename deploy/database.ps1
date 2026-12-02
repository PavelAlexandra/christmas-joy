<#
.SYNOPSIS
  Backs up (downloads) or restores (uploads) the production SQLite database.

.DESCRIPTION
  The database lives on the Web App at /home/data/christmas-trend.db. This uses the App Service
  file API (Kudu) with your `az login` identity. After an upload the app is restarted.

.EXAMPLE
  ./deploy/database.ps1 -AppName trend-secret-santa -Action Download            # backup to ./artifacts/
  ./deploy/database.ps1 -AppName trend-secret-santa -Action Upload -File ./ChristmasJoy.App/AppData/christmas-trend.db
#>
param(
    [Parameter(Mandatory = $true)][string]$AppName,
    [Parameter(Mandatory = $true)][ValidateSet("Download", "Upload")][string]$Action,
    [string]$File,
    [string]$ResourceGroup = "rg-secret-santa"
)

$ErrorActionPreference = "Stop"

$token = az account get-access-token --query accessToken -o tsv
if ($LASTEXITCODE -ne 0 -or -not $token) { throw "Not signed in to Azure. Run: az login" }
$headers = @{ Authorization = "Bearer $token" }
# Kudu's file API root is /home on Linux App Service. Look up the Kudu (scm) host: newer apps have
# addresses like <name>-<hash>.<region>.azurewebsites.net, not <name>.azurewebsites.net.
$scmHost = az webapp show --name $AppName --resource-group $ResourceGroup --query "hostNameSslStates[?hostType=='Repository'].name | [0]" -o tsv
if ($LASTEXITCODE -ne 0 -or -not $scmHost) { throw "Web app '$AppName' not found in resource group '$ResourceGroup'." }
$uri = "https://$scmHost/api/vfs/data/christmas-trend.db"

if ($Action -eq "Download") {
    $root = Split-Path $PSScriptRoot -Parent
    if (-not $File) {
        New-Item -ItemType Directory -Force (Join-Path $root "artifacts") | Out-Null
        $File = Join-Path $root ("artifacts/christmas-trend-{0:yyyyMMdd-HHmm}.db" -f (Get-Date))
    }
    Invoke-WebRequest -Uri $uri -Headers $headers -OutFile $File -UseBasicParsing
    Write-Host "Backup saved to $File" -ForegroundColor Green
    return
}

if (-not $File -or -not (Test-Path $File)) { throw "Pass -File <path to christmas-trend.db> to upload." }
# Do this while nobody is using the app: the file is replaced, then the app restarts so it reopens
# the database cleanly (and applies any pending migrations to the uploaded copy).
Invoke-WebRequest -Uri $uri -Method Put -Headers ($headers + @{ "If-Match" = "*" }) `
    -InFile $File -ContentType "application/octet-stream" -UseBasicParsing | Out-Null
Write-Host "Uploaded $File" -ForegroundColor Green
Write-Host "Restarting $AppName..."
az webapp restart --name $AppName --resource-group $ResourceGroup -o none
if ($LASTEXITCODE -ne 0) { throw "Restart failed; restart the app from the Azure portal." }

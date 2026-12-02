<#
.SYNOPSIS
  Creates the Azure resources for Secret Santa Trend (run once).

.DESCRIPTION
  Resource group + Linux App Service plan (B1 by default, about 13 USD/month) + Web App on .NET 10,
  with production settings: random JWT signing key, first admin email, HTTPS only, Always On.
  If the subscription has no B1 quota ("Operation cannot be completed without additional quota"),
  try another -Location, request quota (https://aka.ms/azure-quota, provider App Service), or use -Sku F1 (free).
  Requires the Azure CLI (`winget install -e --id Microsoft.AzureCLI`) and `az login`.

.EXAMPLE
  ./deploy/provision-azure.ps1 -AppName trend-secret-santa -AdminEmail you@company.com
#>
param(
    # Globally unique; becomes https://<AppName>.azurewebsites.net
    [Parameter(Mandatory = $true)][string]$AppName,
    # First admin, created automatically on the empty production database (signs in with Microsoft)
    [Parameter(Mandatory = $true)][string]$AdminEmail,
    [string]$ResourceGroup = "rg-secret-santa",
    [string]$Location = "westeurope",
    [string]$Sku = "B1"
)

$ErrorActionPreference = "Stop"

function Invoke-Az {
    & az @args
    if ($LASTEXITCODE -ne 0) { throw "az $($args -join ' ') failed (exit code $LASTEXITCODE)" }
}

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    throw "Azure CLI not found. Install it with: winget install -e --id Microsoft.AzureCLI  (then open a new terminal and run: az login)"
}

$account = az account show --query "{name:name, id:id}" -o tsv 2>$null
if ($LASTEXITCODE -ne 0) { throw "Not signed in to Azure. Run: az login" }
Write-Host "Azure subscription: $account" -ForegroundColor Cyan

$plan = "$AppName-plan"

Write-Host "1/5 Resource group '$ResourceGroup' in $Location..."
Invoke-Az group create --name $ResourceGroup --location $Location -o none

Write-Host "2/5 App Service plan '$plan' ($Sku, Linux)..."
Invoke-Az appservice plan create --name $plan --resource-group $ResourceGroup --location $Location --sku $Sku --is-linux -o none

Write-Host "3/5 Web App '$AppName' (.NET 10)..."
Invoke-Az webapp create --name $AppName --resource-group $ResourceGroup --plan $plan --runtime "DOTNETCORE:10.0" -o none

Write-Host "4/5 App settings (random JWT signing key, first admin)..."
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$jwtKey = -join ($bytes | ForEach-Object { $_.ToString("x2") })   # 64 hex characters, never printed
Invoke-Az webapp config appsettings set --name $AppName --resource-group $ResourceGroup -o none --settings `
    "ASPNETCORE_ENVIRONMENT=Production" `
    "JwtIssuerOptions__SecretKey=$jwtKey" `
    "Bootstrap__AdminEmail=$AdminEmail"

# Always On isn't available on the Free (F1) tier: there the app sleeps when idle (slow first load)
$alwaysOn = if ($Sku -match '^(F1|FREE|D1|SHARED)$') { "false" } else { "true" }
Write-Host "5/5 HTTPS only, Always On=$alwaysOn, startup command..."
Invoke-Az webapp config set --name $AppName --resource-group $ResourceGroup -o none `
    --startup-file "dotnet ChristmasJoy.App.dll" --always-on $alwaysOn --min-tls-version 1.2 --ftps-state Disabled
Invoke-Az webapp update --name $AppName --resource-group $ResourceGroup --https-only true -o none

$url = "https://$AppName.azurewebsites.net/"
Write-Host ""
Write-Host "Done. The site will be: $url" -ForegroundColor Green
Write-Host "Next steps:"
Write-Host "  1. Entra admin center > App registrations > your app > Authentication > Single-page application:"
Write-Host "     add the redirect URI  $url"
Write-Host "  2. Deploy the app:  ./deploy/publish.ps1 -AppName $AppName -ResourceGroup $ResourceGroup"

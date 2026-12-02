<#
.SYNOPSIS
  Builds Secret Santa Trend (Angular + ASP.NET Core) and deploys it to the Azure Web App.

.DESCRIPTION
  1. builds the Angular app (production) into ChristmasJoy.App/wwwroot
  2. publishes the backend (Release) together with wwwroot into artifacts/publish
  3. zips it into artifacts/christmas-joy.zip
  4. deploys the zip with `az webapp deploy` (skip with -SkipDeploy to only build the package)
  The production database lives in /home/data on the server and is never part of the package,
  so redeploying does not touch your data.

.EXAMPLE
  ./deploy/publish.ps1 -AppName trend-secret-santa
  ./deploy/publish.ps1 -SkipDeploy      # just build artifacts/christmas-joy.zip
#>
param(
    [string]$AppName,
    [string]$ResourceGroup = "rg-secret-santa",
    [switch]$SkipDeploy
)

$ErrorActionPreference = "Stop"

function Invoke-Checked([string]$what, [scriptblock]$command) {
    Write-Host "== $what" -ForegroundColor Cyan
    # Windows PowerShell 5.1 turns any stderr output of native tools into a terminating error when
    # ErrorActionPreference is Stop; judge success by the exit code instead.
    $previous = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try { & $command 2>&1 | ForEach-Object { "$_" } }
    finally { $ErrorActionPreference = $previous }
    if ($LASTEXITCODE -ne 0) { throw "$what failed (exit code $LASTEXITCODE)" }
}

if (-not $SkipDeploy -and -not $AppName) { throw "Pass -AppName <name> to deploy, or -SkipDeploy to only build the package." }

$root = Split-Path $PSScriptRoot -Parent
$app = Join-Path $root "ChristmasJoy.App"
$artifacts = Join-Path $root "artifacts"
$publishDir = Join-Path $artifacts "publish"
$zip = Join-Path $artifacts "christmas-joy.zip"

# Empty the publish folder rather than deleting it: the folder itself may be open in an editor or terminal
New-Item -ItemType Directory -Force $publishDir | Out-Null
Get-ChildItem $publishDir -Force | Remove-Item -Recurse -Force

Push-Location $app
try {
    Invoke-Checked "npm ci (frontend dependencies)" { npm ci --no-audit --no-fund }
    Invoke-Checked "Angular production build -> wwwroot" { npm run build }
    if (-not (Test-Path (Join-Path $app "wwwroot\index.html"))) { throw "Angular build did not produce wwwroot/index.html" }
    Invoke-Checked "dotnet publish (Release)" { dotnet publish ChristmasJoy.App.csproj -c Release -o $publishDir --nologo }
}
finally {
    Pop-Location
}

if (Test-Path (Join-Path $publishDir "appsettings.Development.json")) {
    throw "appsettings.Development.json must not be deployed (it contains the local JWT key)."
}

Write-Host "== Zipping package"
if (Test-Path $zip) { Remove-Item $zip -Force }
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
# Linux App Service needs '/' separators in the zip. Windows PowerShell 5.1 (.NET Framework) writes '\' with
# ZipFile.CreateFromDirectory and Compress-Archive, so add every file with an explicit forward-slash name.
$archive = [System.IO.Compression.ZipFile]::Open($zip, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    $prefix = (Resolve-Path $publishDir).Path.TrimEnd('\') + '\'
    Get-ChildItem $publishDir -Recurse -File | ForEach-Object {
        $name = $_.FullName.Substring($prefix.Length).Replace('\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $name, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
}
finally { $archive.Dispose() }
Write-Host ("Package: {0} ({1:N1} MB)" -f $zip, ((Get-Item $zip).Length / 1MB)) -ForegroundColor Green

if ($SkipDeploy) { return }

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    throw "Azure CLI not found. Install it with: winget install -e --id Microsoft.AzureCLI"
}
# The package is already built: make sure App Service doesn't try to build it again (that fails and empties the site)
Invoke-Checked "Disabling server-side build" { az webapp config appsettings set --resource-group $ResourceGroup --name $AppName --settings SCM_DO_BUILD_DURING_DEPLOYMENT=false -o none }
# --track-status false: don't wait on the runtime status, which can keep polling long after the site is up
Invoke-Checked "Deploying to $AppName" { az webapp deploy --resource-group $ResourceGroup --name $AppName --src-path $zip --type zip --track-status false }
$siteHost = az webapp show --resource-group $ResourceGroup --name $AppName --query defaultHostName -o tsv
Write-Host "Deployed: https://$siteHost/  (the first request after a deploy can take ~30 seconds)" -ForegroundColor Green

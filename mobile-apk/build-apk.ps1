# ============================================================
# Kurd Cabin - Direct Android APK Builder (Windows PowerShell 5.1)
# Builds a sideloadable APK without publishing to Google Play Store.
# Usage:  cd mobile-apk ; .\build-apk.ps1
# ============================================================
param(
  [switch]$Release
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..")
$WebDir = Join-Path $ScriptDir "www"
$DownloadsDir = Join-Path $ProjectRoot "downloads"
$OutApk = Join-Path $DownloadsDir "kurd-cabin.apk"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Kurd Cabin - Direct Android APK Builder" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Verify prerequisites
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js not found. Install Node.js 20+ from https://nodejs.org/"
}
if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
  throw "Java JDK not found. Install Temurin JDK 17+ from https://adoptium.net/"
}
if (-not $env:ANDROID_HOME -and -not $env:ANDROID_SDK_ROOT) {
  Write-Host "[!] ANDROID_HOME is not set on this computer." -ForegroundColor Yellow
  Write-Host "    Option A: Install Android Studio and set ANDROID_HOME." -ForegroundColor Yellow
  Write-Host "    Option B (Recommended, Free): Push to GitHub and run the" -ForegroundColor Green
  Write-Host "              'Build Kurd Cabin Android APK' GitHub Actions workflow!" -ForegroundColor Green
  Write-Host "    Option C: Package https://kurdcabin.infinityfreeapp.com/ via pwabuilder.com" -ForegroundColor Green
  exit 1
}

# 2. Prepare web assets inside mobile-apk/www
Write-Host "[1/5] Preparing web assets..." -ForegroundColor Green
if (Test-Path $WebDir) {
  Remove-Item -Recurse -Force $WebDir
}
New-Item -ItemType Directory -Force -Path $WebDir | Out-Null

$ItemsToCopy = @(
  "index.html",
  "manifest.json",
  "sw.js",
  "css",
  "js",
  "icons",
  "images"
)
foreach ($Item in $ItemsToCopy) {
  $Src = Join-Path $ProjectRoot $Item
  if (Test-Path $Src) {
    Copy-Item -Recurse -Force $Src (Join-Path $WebDir $Item)
  }
}

# Copy root capacitor.config.json into mobile-apk if not present
$CapConfigSrc = Join-Path $ProjectRoot "capacitor.config.json"
$CapConfigDst = Join-Path $ScriptDir "capacitor.config.json"
if (Test-Path $CapConfigSrc) {
  Copy-Item -Force $CapConfigSrc $CapConfigDst
}

# 3. Install npm packages & add Android platform
Push-Location $ScriptDir
try {
  Write-Host "[2/5] Installing Capacitor dependencies..." -ForegroundColor Green
  if (-not (Test-Path (Join-Path $ScriptDir "node_modules"))) {
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
  }

  $AndroidDir = Join-Path $ScriptDir "android"
  if (-not (Test-Path $AndroidDir)) {
    Write-Host "[3/5] Generating Android project (Capacitor)..." -ForegroundColor Green
    npx cap add android
    if ($LASTEXITCODE -ne 0) { throw "npx cap add android failed." }
  } else {
    Write-Host "[3/5] Syncing web assets to Android project..." -ForegroundColor Green
    npx cap sync android
    if ($LASTEXITCODE -ne 0) { throw "npx cap sync android failed." }
  }

  # 4. Compile APK via Gradle
  Write-Host "[4/5] Compiling Android APK..." -ForegroundColor Green
  Push-Location $AndroidDir
  try {
    if ($Release) {
      .\gradlew.bat assembleRelease
      if ($LASTEXITCODE -ne 0) { throw "assembleRelease failed." }
      $BuiltApk = Join-Path $AndroidDir "app\build\outputs\apk\release\app-release-unsigned.apk"
      if (-not (Test-Path $BuiltApk)) {
        $BuiltApk = Join-Path $AndroidDir "app\build\outputs\apk\release\app-release.apk"
      }
    } else {
      .\gradlew.bat assembleDebug
      if ($LASTEXITCODE -ne 0) { throw "assembleDebug failed." }
      $BuiltApk = Join-Path $AndroidDir "app\build\outputs\apk\debug\app-debug.apk"
    }
  } finally {
    Pop-Location
  }

  if (-not (Test-Path $BuiltApk)) {
    throw "APK output not found at: $BuiltApk"
  }

  # 5. Copy to downloads/kurd-cabin.apk & print checksum
  Write-Host "[5/5] Copying APK to downloads/kurd-cabin.apk..." -ForegroundColor Green
  New-Item -ItemType Directory -Force -Path $DownloadsDir | Out-Null
  Copy-Item -Force $BuiltApk $OutApk

  $SizeMB = [Math]::Round(((Get-Item $OutApk).Length / 1MB), 2)
  $Hash = (Get-FileHash -Path $OutApk -Algorithm SHA256).Hash

  Write-Host ""
  Write-Host "SUCCESS! APK ready for direct distribution:" -ForegroundColor Green
  Write-Host "  File:   $OutApk" -ForegroundColor White
  Write-Host "  Size:   $SizeMB MB" -ForegroundColor White
  Write-Host "  SHA256: $Hash" -ForegroundColor White
  Write-Host ""
  Write-Host "Upload downloads/kurd-cabin.apk to your InfinityFree htdocs/downloads/ folder" -ForegroundColor Cyan
  Write-Host "(or host on GitHub Releases / Cloudflare R2 and set the URL in Admin Settings)." -ForegroundColor Cyan
} finally {
  Pop-Location
}

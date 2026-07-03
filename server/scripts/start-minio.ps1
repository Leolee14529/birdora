param(
  [string]$MinioExe = $env:MINIO_EXE,
  [string]$DataDir = $env:MINIO_DATA_DIR,
  [int]$ApiPort = 9000,
  [int]$ConsolePort = 9001
)

$ErrorActionPreference = "Stop"

$ServerRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$EnvFile = Join-Path $ServerRoot ".env"
if (-not $DataDir) {
  $DataDir = Join-Path $ServerRoot "data\minio"
}
$DataDir = [System.IO.Path]::GetFullPath($DataDir)
$PidFile = Join-Path $DataDir "minio.pid"
$StdoutLog = Join-Path $DataDir "minio.out.log"
$StderrLog = Join-Path $DataDir "minio.err.log"

function Get-DotEnvValue([string]$Name) {
  if (-not (Test-Path -LiteralPath $EnvFile)) {
    return ""
  }
  $line = Get-Content -LiteralPath $EnvFile |
    Where-Object { $_ -match "^\s*$([regex]::Escape($Name))\s*=" } |
    Select-Object -First 1
  if (-not $line) {
    return ""
  }
  $value = ($line -replace "^\s*$([regex]::Escape($Name))\s*=\s*", "").Trim()
  return $value.Trim('"').Trim("'")
}

if (-not $MinioExe) {
  $command = Get-Command minio.exe -ErrorAction SilentlyContinue
  if ($command) {
    $MinioExe = $command.Source
  }
}

if (-not $MinioExe) {
  $localExe = Join-Path $ServerRoot "bin\minio.exe"
  if (Test-Path -LiteralPath $localExe) {
    $MinioExe = $localExe
  }
}

if (-not $MinioExe -or -not (Test-Path -LiteralPath $MinioExe)) {
  Write-Host "[ERROR] minio.exe not found." -ForegroundColor Red
  Write-Host "Download the Windows binary from https://min.io/download and either:"
  Write-Host "  1. Put it at server\bin\minio.exe, or"
  Write-Host "  2. Set MINIO_EXE to its full path before running this script."
  exit 1
}

$listener = Get-NetTCPConnection -LocalPort $ApiPort -State Listen -ErrorAction SilentlyContinue
if ($listener) {
  $owners = ($listener | Select-Object -ExpandProperty OwningProcess -Unique) -join ", "
  Write-Host "[ERROR] Port $ApiPort is already in use by process(es): $owners. MinIO was not started." -ForegroundColor Red
  exit 1
}

New-Item -ItemType Directory -Force -Path $DataDir | Out-Null

$accessKey = Get-DotEnvValue "MINIO_ACCESS_KEY"
$secretKey = Get-DotEnvValue "MINIO_SECRET_KEY"
if (-not $accessKey) { $accessKey = "minioadmin" }
if (-not $secretKey) { $secretKey = "minioadmin" }

$env:MINIO_ROOT_USER = $accessKey
$env:MINIO_ROOT_PASSWORD = $secretKey

$process = Start-Process `
  -FilePath $MinioExe `
  -ArgumentList @("server", $DataDir, "--address", ":$ApiPort", "--console-address", ":$ConsolePort") `
  -WindowStyle Hidden `
  -RedirectStandardOutput $StdoutLog `
  -RedirectStandardError $StderrLog `
  -PassThru

Set-Content -LiteralPath $PidFile -Value $process.Id
Write-Host "MinIO is starting on http://localhost:$ApiPort (console: http://localhost:$ConsolePort, pid: $($process.Id))"

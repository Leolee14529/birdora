$ErrorActionPreference = "Stop"

$ServerRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$DataDir = Join-Path $ServerRoot "data\minio"
$PidFile = Join-Path $DataDir "minio.pid"

if (-not (Test-Path -LiteralPath $PidFile)) {
  Write-Host "No MinIO pid file found. Nothing was stopped."
  exit 0
}

$pidText = (Get-Content -LiteralPath $PidFile -ErrorAction SilentlyContinue | Select-Object -First 1).Trim()
if (-not $pidText -or -not ($pidText -match "^\d+$")) {
  Remove-Item -LiteralPath $PidFile -Force
  Write-Host "Invalid MinIO pid file was removed."
  exit 0
}

$process = Get-Process -Id ([int]$pidText) -ErrorAction SilentlyContinue
if (-not $process) {
  Remove-Item -LiteralPath $PidFile -Force
  Write-Host "MinIO process is not running. Stale pid file was removed."
  exit 0
}

if ($process.ProcessName -notmatch "^minio") {
  Write-Host "[ERROR] Pid file points to process $($process.Id) ($($process.ProcessName)); it was not stopped." -ForegroundColor Red
  exit 1
}

Stop-Process -Id $process.Id -Force
Remove-Item -LiteralPath $PidFile -Force
Write-Host "MinIO process $($process.Id) stopped."

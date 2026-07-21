$ErrorActionPreference = "Stop"

$PgCtl = "F:\Desktop\pg17\pgsql\bin\pg_ctl.exe"
$DataDir = "F:\Desktop\pg17\data"
$Port = 5433

if (-not (Test-Path -LiteralPath $PgCtl)) {
  Write-Host "[ERROR] pg_ctl not found: $PgCtl" -ForegroundColor Red
  exit 1
}

& $PgCtl -D $DataDir status *> $null
if ($LASTEXITCODE -ne 0) {
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  if ($listener) {
    $owners = ($listener | Select-Object -ExpandProperty OwningProcess -Unique) -join ", "
    Write-Warning "No PostgreSQL server registered for $DataDir, but port $Port is in use by process(es): $owners"
  } else {
    Write-Host "PostgreSQL is not running from $DataDir"
  }
  exit 0
}

& $PgCtl -D $DataDir -m fast -w -t 30 stop
if ($LASTEXITCODE -ne 0) {
  Write-Host "[ERROR] PostgreSQL failed to stop" -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host "PostgreSQL stopped"

$ErrorActionPreference = "Stop"

$PgCtl = "F:\Desktop\pg17\pgsql\bin\pg_ctl.exe"
$DataDir = "F:\Desktop\pg17\data"
$LogFile = "F:\Desktop\pg17\pg.log"
$Port = 5433

if (-not (Test-Path -LiteralPath $PgCtl)) {
  Write-Host "[ERROR] pg_ctl not found: $PgCtl" -ForegroundColor Red
  exit 1
}

& $PgCtl -D $DataDir status *> $null
if ($LASTEXITCODE -eq 0) {
  Write-Host "PostgreSQL is already running from $DataDir"
  exit 0
}

$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($listener) {
  $owners = ($listener | Select-Object -ExpandProperty OwningProcess -Unique) -join ", "
  Write-Host "[ERROR] Port $Port is already in use by process(es): $owners. PostgreSQL was not started." -ForegroundColor Red
  exit 1
}

& $PgCtl -D $DataDir -l $LogFile -o "-p $Port" -w -t 30 start
if ($LASTEXITCODE -ne 0) {
  Write-Host "[ERROR] PostgreSQL failed to start. See log: $LogFile" -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host "PostgreSQL is running on localhost:$Port (database: birdora, user: postgres/postgres)"

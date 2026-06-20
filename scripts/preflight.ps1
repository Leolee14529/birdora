param(
  [ValidateSet("FileSystem", "Staged")]
  [string]$Phase = "FileSystem",
  [string]$Root = (Resolve-Path "$PSScriptRoot\..").Path
)

$ErrorActionPreference = "Stop"
$failed = $false

function Fail($message) {
  Write-Host "[FAIL] $message" -ForegroundColor Red
  $script:failed = $true
}

function Pass($message) {
  Write-Host "[PASS] $message" -ForegroundColor Green
}

function RelPath($fullPath) {
  return $fullPath.Substring($Root.Length).TrimStart([char[]]@('\','/')).Replace('\', '/')
}

function Test-ForbiddenPath($path) {
  return (
    $path -match "(^|/)\.env($|/)" -or
    $path -match "(^|/)\.env\.(?!example$)" -or
    $path -match "(^|/)node_modules(/|$)" -or
    $path -match "(^|/)dist(/|$)" -or
    $path -match "(^|/)unpackage(/|$)" -or
    $path -match "(^|/)uploads(/|$)" -or
    $path -match "(^|/)data(/|$)" -or
    $path -eq ".demo_log.txt" -or
    $path -match "(^|/).*\.log($|\.)" -or
    $path -eq "app/project.private.config.json" -or
    $path -eq "app/docs/小程序开发深度教程.md" -or
    $path -match "^app/docs/superpowers(/|$)" -or
    $path -match "^server/ai-service/\.venv(/|$)" -or
    $path -match "^server/ai-service/models(/|$)" -or
    $path -match "^server/ai-service/__pycache__(/|$)"
  )
}

if ($Phase -eq "FileSystem") {
  if (Test-Path -LiteralPath "$Root\server\package-lock.json") {
    Pass "server/package-lock.json exists"
  } else {
    Fail "server/package-lock.json is missing"
  }

  $envFiles = Get-ChildItem -LiteralPath $Root -Recurse -Force -File -Filter ".env*" |
    Where-Object { $_.FullName -notmatch "\\node_modules\\|\\.git\\" }

  foreach ($envFile in $envFiles) {
    $relative = RelPath $envFile.FullName
    if ($envFile.Name -eq ".env.example") {
      Pass "Allowed env example: $relative"
    } else {
      Fail "Forbidden env file exists: $relative"
    }
  }

  foreach ($p in @(
    "app\node_modules", "app\dist", "app\unpackage",
    "server\node_modules", "server\uploads", "server\data",
    "server\ai-service\.venv", "server\ai-service\models",
    "server\ai-service\__pycache__"
  )) {
    if (Test-Path -LiteralPath "$Root\$p") {
      Fail "$p should not exist in new repo"
    } else {
      Pass "$p is absent"
    }
  }

  if (Test-Path -LiteralPath "$Root\app\project.private.config.json") {
    Fail "app/project.private.config.json should not exist"
  } else {
    Pass "app/project.private.config.json is absent"
  }

  if (Test-Path -LiteralPath "$Root\app\project.private.config.example.json") {
    Pass "project.private.config.example.json exists"
  } else {
    Fail "project.private.config.example.json is missing"
  }

  if (Test-Path -LiteralPath "$Root\app\docs\小程序开发深度教程.md") {
    Fail "sensitive tutorial doc should be excluded"
  } else {
    Pass "sensitive tutorial doc is excluded"
  }
}

if ($Phase -eq "Staged") {
  Push-Location $Root
  try {
    $staged = git diff --cached --name-only
    if (-not $staged) {
      Fail "No staged files found. Run git add before Staged preflight."
    }

    foreach ($file in $staged) {
      $normalized = $file.Replace('\', '/')
      if (Test-ForbiddenPath $normalized) {
        Fail "Forbidden staged file: $normalized"
      }
    }

    if ($staged -contains ".env.example" -or $staged -contains "server/.env.example") {
      Pass ".env.example is staged"
    } else {
      Write-Host "[WARN] No .env.example found in staged files; confirm this is intentional." -ForegroundColor Yellow
    }

    if (-not $failed) {
      Pass "No forbidden files are staged"
    }
  } finally {
    Pop-Location
  }
}

if ($failed) { exit 1 }
exit 0

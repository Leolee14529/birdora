param(
  [string]$Root = (Resolve-Path "$PSScriptRoot\..").Path,
  [switch]$AllowReview
)

$ErrorActionPreference = "Stop"

$excludeDirParts = @(
  "\.git\",
  "\node_modules\",
  "\dist\",
  "\unpackage\",
  "\uploads\",
  "\data\",
  "\ai-service\.venv\",
  "\ai-service\models\",
  "\ai-service\__pycache__\"
)

$binaryExtensions = @(
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico",
  ".mp4", ".mov", ".avi",
  ".ttf", ".otf", ".woff", ".woff2",
  ".pdf", ".zip", ".rar", ".7z"
)

$highPatterns = @(
  @{ Type = "AWS_ACCESS_KEY"; Pattern = "AKIA[0-9A-Z]{16}" },
  @{ Type = "RSA_PRIVATE_KEY"; Pattern = "BEGIN RSA PRIVATE KEY" },
  @{ Type = "OPENSSH_PRIVATE_KEY"; Pattern = "BEGIN OPENSSH PRIVATE KEY" },
  @{ Type = "MONGODB_URL"; Pattern = "mongodb://[^`"'\s]+" },
  @{ Type = "MYSQL_URL"; Pattern = "mysql://[^`"'\s]+" },
  @{ Type = "POSTGRES_URL"; Pattern = "(postgres://|postgresql://)[^`"'\s]+" },
  @{ Type = "REDIS_URL"; Pattern = "redis://[^`"'\s]+" }
)

$reviewPatterns = @(
  @{ Type = "JWT_SECRET"; Pattern = "JWT_SECRET" },
  @{ Type = "WX_APPSECRET"; Pattern = "WX_APPSECRET|appsecret" },
  @{ Type = "DATABASE_URL"; Pattern = "DATABASE_URL" },
  @{ Type = "MINIO_ACCESS_KEY"; Pattern = "MINIO_ACCESS_KEY|accessKey" },
  @{ Type = "MINIO_SECRET_KEY"; Pattern = "MINIO_SECRET_KEY" },
  @{ Type = "PASSWORD"; Pattern = "password" },
  @{ Type = "SECRET"; Pattern = "secret" },
  @{ Type = "TOKEN"; Pattern = "token" },
  @{ Type = "PRIVATE_KEY"; Pattern = "private_key" }
)

$allowedExampleValues = @(
  "change-me",
  "your-secret-here",
  "your-database-url-here",
  "change-me-access-key",
  "change-me-secret-key",
  "localhost",
  "127.0.0.1",
  "example"
)

function Should-SkipFile($filePath) {
  $normalized = $filePath.Replace("/", "\")
  if ($normalized.EndsWith("\scripts\scan-secrets.ps1", [System.StringComparison]::OrdinalIgnoreCase)) {
    return $true
  }
  foreach ($part in $excludeDirParts) {
    if ($normalized.Contains($part)) { return $true }
  }
  return $false
}

function Is-AllowedExampleLine($relativePath, $line) {
  if ($relativePath -notmatch "\.env\.example$") { return $false }
  foreach ($value in $allowedExampleValues) {
    if ($line -match [regex]::Escape($value)) { return $true }
  }
  return $false
}

function RelPath($fullPath) {
  return $fullPath.Substring($Root.Length).TrimStart([char[]]@('\','/')).Replace('\', '/')
}

$highHits = @()
$reviewHits = @()

$files = Get-ChildItem -LiteralPath $Root -Recurse -File -Force |
  Where-Object {
    -not (Should-SkipFile $_.FullName) -and
    -not ($binaryExtensions -contains $_.Extension.ToLowerInvariant())
  }

foreach ($file in $files) {
  $relative = RelPath $file.FullName
  $lineNo = 0

  Get-Content -LiteralPath $file.FullName -Encoding UTF8 -ErrorAction SilentlyContinue | ForEach-Object {
    $lineNo += 1
    $line = $_

    foreach ($rule in $highPatterns) {
      if ($line -match $rule.Pattern) {
        $highHits += [pscustomobject]@{
          Severity = "HIGH"; Type = $rule.Type; File = $relative; Line = $lineNo; Text = $line.Trim()
        }
      }
    }

    foreach ($rule in $reviewPatterns) {
      if ($line -match $rule.Pattern) {
        if (-not (Is-AllowedExampleLine $relative $line)) {
          $reviewHits += [pscustomobject]@{
            Severity = "REVIEW"; Type = $rule.Type; File = $relative; Line = $lineNo; Text = $line.Trim()
          }
        }
      }
    }
  }
}

if ($highHits.Count -gt 0) {
  Write-Host "HIGH secret findings. Commit is blocked." -ForegroundColor Red
  $highHits | Format-Table -AutoSize
  exit 1
}

if ($reviewHits.Count -gt 0) {
  Write-Host "REVIEW findings need manual confirmation:" -ForegroundColor Yellow
  $reviewHits | Format-Table -AutoSize
  if (-not $AllowReview) {
    Write-Host "Re-run with -AllowReview only after manual confirmation." -ForegroundColor Yellow
    exit 2
  }
}

Write-Host "Secret scan passed." -ForegroundColor Green
exit 0

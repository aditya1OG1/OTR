param(
  [switch]$SkipServices
)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (!(Test-Path ".venv")) { py -3 -m venv .venv }
& ".\.venv\Scripts\python.exe" -m pip install --upgrade pip
& ".\.venv\Scripts\python.exe" -m pip install -r backend\requirements.txt

if (!(Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  Write-Warning "Created .env from .env.example. Configure SFTP, notifications and DASHBOARD_PASSWORD_HASH before starting."
}

New-Item -ItemType Directory -Force -Path storage, logs | Out-Null

Push-Location frontend
try {
  npm install --no-audit --no-fund
  npm run build
} finally {
  Pop-Location
}

if ($SkipServices) {
  Write-Host "Dependencies installed and frontend built. Services were not installed (-SkipServices)."
  return
}

if (!(Test-Path "services\winsw.exe")) {
  throw "Place the IT-approved WinSW binary at services\winsw.exe, then rerun (or use -SkipServices)."
}

Copy-Item services\winsw.exe services\MCX-OTR-Worker.exe -Force
Copy-Item services\winsw.exe services\MCX-OTR-API.exe -Force

Push-Location services
try {
  .\MCX-OTR-Worker.exe install
  .\MCX-OTR-API.exe install
} finally {
  Pop-Location
}
Write-Host "Services installed. Verify .env, the SFTP host key and the firewall rule, then run scripts\start.ps1."

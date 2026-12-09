$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root
& "$PSScriptRoot\check-ports.ps1" -IncludeFrontendDev

if (!(Test-Path ".venv\Scripts\python.exe")) { throw "Run scripts\install.ps1 -SkipServices first." }
if (!(Test-Path "frontend\node_modules")) { throw "Run npm install inside frontend first." }

$Python = Join-Path $Root ".venv\Scripts\python.exe"
$Backend = Join-Path $Root "backend"

Start-Process powershell -WorkingDirectory $Backend -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle='MCX OTR API'; & '$Python' -m app.run_api"
Start-Process powershell -WorkingDirectory $Backend -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle='MCX OTR Worker'; & '$Python' -m app.workers.main"

Write-Host "API and worker started in separate windows. Dashboard: http://127.0.0.1:5185"
Set-Location frontend
npm run dev

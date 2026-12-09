param(
  [switch]$IncludeFrontendDev
)

$ErrorActionPreference = "Stop"

$Ports = @(
  @{ Name = "MCX OTR API"; Port = 8185 }
)
if ($IncludeFrontendDev) {
  $Ports += @{ Name = "MCX OTR Frontend Dev"; Port = 5185 }
}

$Listeners = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue

$Busy = @()
foreach ($Item in $Ports) {
  $Listener = $Listeners | Where-Object { $_.LocalPort -eq $Item.Port } | Select-Object -First 1
  if ($Listener) {
    $Process = Get-Process -Id $Listener.OwningProcess -ErrorAction SilentlyContinue
    $ProcessName = if ($Process) { $Process.ProcessName } else { "Unknown process" }
    $Busy += "$($Item.Name): port $($Item.Port) is occupied by $ProcessName (PID $($Listener.OwningProcess))"
  }
}

if ($Busy.Count -gt 0) {
  Write-Host "MCX OTR Utility cannot start because a required port is already in use:" -ForegroundColor Red
  $Busy | ForEach-Object { Write-Host " - $_" -ForegroundColor Red }
  throw "Resolve the port conflict or change the dedicated port consistently in all related configuration files."
}

Write-Host "Port preflight passed." -ForegroundColor Green

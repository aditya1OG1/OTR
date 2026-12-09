$ErrorActionPreference = "Stop"
$Services = "MCX-OTR-Worker", "MCX-OTR-API"
$Stopped = Get-Service $Services | Where-Object Status -ne "Running"
if ($Stopped | Where-Object Name -eq "MCX-OTR-API") { & "$PSScriptRoot\check-ports.ps1" }
$Stopped | Start-Service
Get-Service $Services

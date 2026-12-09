param(
  [string]$Destination = "backups"
)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root
New-Item -ItemType Directory -Force -Path $Destination | Out-Null
$Stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$Target = Join-Path $Destination "mcx_otr_$Stamp.zip"
$Items = @("storage\state", "storage\latest", ".env") | Where-Object { Test-Path $_ }
Compress-Archive -Path $Items -DestinationPath $Target -CompressionLevel Optimal
Get-ChildItem $Destination -Filter "mcx_otr_*.zip" | Sort-Object LastWriteTime -Descending | Select-Object -Skip 30 | Remove-Item -Force
Write-Host "Backup written to $Target (contains .env secrets; store it securely)."

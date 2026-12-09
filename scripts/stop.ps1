Stop-Service MCX-OTR-API -ErrorAction SilentlyContinue
Stop-Service MCX-OTR-Worker -ErrorAction SilentlyContinue
Get-Service MCX-OTR-Worker, MCX-OTR-API -ErrorAction SilentlyContinue

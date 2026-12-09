# Run as Administrator. Replace with the actual office subnet.
$OfficeSubnet = "192.168.1.0/24"
$DashboardPort = 8185

New-NetFirewallRule `
  -DisplayName "MCX OTR Dashboard TCP $DashboardPort" `
  -Direction Inbound `
  -Action Allow `
  -Protocol TCP `
  -LocalPort $DashboardPort `
  -RemoteAddress $OfficeSubnet `
  -Profile Domain,Private

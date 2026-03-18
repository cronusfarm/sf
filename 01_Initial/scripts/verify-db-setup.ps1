$ErrorActionPreference = "Stop"

Write-Host "SmartFarm DB setup verification" -ForegroundColor Cyan

$envFile = Join-Path (Join-Path $PSScriptRoot "..") "web\.env.local"
if (-not (Test-Path $envFile)) {
  Write-Host "web/.env.local not found. Run env setup first." -ForegroundColor Red
  exit 1
}

$mysqlExe = Get-Command mysql -ErrorAction SilentlyContinue
if (-not $mysqlExe) {
  Write-Host "'mysql' client not found in PATH." -ForegroundColor Red
  exit 1
}

Write-Host "Checking MySQL connection (smartfarm DB)..." -ForegroundColor Yellow
$cmd = "mysql -u smartfarm -p smartfarm -e `"SHOW TABLES;`""
Write-Host "  Command: $cmd"
Write-Host "  If prompted, enter password for user 'smartfarm'." -ForegroundColor DarkGray

cmd /c $cmd

Write-Host "`nIf you see tables like 'sensor_data', 'actuator_control', 'actuator_status', setup is OK." -ForegroundColor Green


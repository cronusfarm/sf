# SmartFarm local: env copy -> optional Mosquitto -> mqtt-ingest + Next (3 windows)
# Run: PowerShell ->  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned (once)
#       .\scripts\run-all-local.ps1
# IMPORTANT: Edit services\mqtt-ingest\.env and web\.env.local with MYSQL_PASSWORD first.

$Initial = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

$Ingest = Join-Path $Initial "services\mqtt-ingest"
$Web = Join-Path $Initial "web"
$MqttConf = Join-Path $Initial "mqtt\mosquitto.conf"

if (-not (Test-Path "$Ingest\.env")) {
  Copy-Item "$Ingest\.env.example" "$Ingest\.env"
  Write-Host "Created $Ingest\.env  -> SET MYSQL_PASSWORD before ingest will work." -ForegroundColor Yellow
}
if (-not (Test-Path "$Web\.env.local")) {
  Copy-Item "$Web\.env.local.example" "$Web\.env.local"
  Write-Host "Created $Web\.env.local  -> SET MYSQL_PASSWORD for web API." -ForegroundColor Yellow
}

Write-Host "npm install (ingest)..." -ForegroundColor Cyan
Set-Location $Ingest
npm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "npm install (web)..." -ForegroundColor Cyan
Set-Location $Web
npm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$Mosq = $null
foreach ($p in @("mosquitto", "C:\Program Files\mosquitto\mosquitto.exe", "C:\Program Files (x86)\mosquitto\mosquitto.exe")) {
  if (Get-Command $p -ErrorAction SilentlyContinue) { $Mosq = (Get-Command $p).Source; break }
  if (Test-Path $p) { $Mosq = $p; break }
}

if ($Mosq) {
  Write-Host "Starting Mosquitto in new window..." -ForegroundColor Cyan
  if (Test-Path $MqttConf) {
    Start-Process -FilePath $Mosq -ArgumentList "-c", "`"$MqttConf`"" -WindowStyle Normal
  } else {
    Start-Process -FilePath $Mosq -WindowStyle Normal
  }
  Start-Sleep -Seconds 2
} else {
  Write-Host "Mosquitto not found. Start broker manually (port 1883)." -ForegroundColor Yellow
}

Write-Host "Starting mqtt-ingest (new window)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$Ingest`"; npm run start"

Start-Sleep -Seconds 2

Write-Host "Starting Next.js (new window) -> http://localhost:3000" -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$Web`"; npm run dev"

Write-Host "Done. Close windows to stop services." -ForegroundColor Green

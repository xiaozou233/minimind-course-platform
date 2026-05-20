$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$FrontendDir = Join-Path $ProjectRoot "frontend"
$BackendDir = Join-Path $ProjectRoot "backend"

Write-Host "MiniMind V2 launcher" -ForegroundColor Cyan
Write-Host "Project: $ProjectRoot"

function Test-Port {
  param([int]$Port)
  $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue |
    Where-Object { $_.State -eq "Listen" } |
    Select-Object -First 1
  return $null -ne $connection
}

if (Test-Port 3001) {
  Write-Host "Frontend V2 is already running on http://127.0.0.1:3001/" -ForegroundColor Green
} else {
  Write-Host "Starting frontend V2 on port 3001..." -ForegroundColor Yellow
  Start-Process -FilePath "cmd.exe" -ArgumentList "/k", "cd /d `"$FrontendDir`" && npm.cmd run dev:v2" -WindowStyle Normal
}

if (Test-Port 9876) {
  Write-Host "Backend is already running on http://127.0.0.1:9876/" -ForegroundColor Green
} else {
  Write-Host "Backend is not running. Course pages still work; login, Web SSH and GPU monitor need backend." -ForegroundColor Yellow
  Write-Host "Recommended backend start command:" -ForegroundColor Cyan
  Write-Host "cd `"$BackendDir`""
  Write-Host ".\server.exe"
  Write-Host ""
  Write-Host "If you need source mode:" -ForegroundColor Cyan
  Write-Host '$env:GOPROXY = "https://goproxy.cn,direct"'
  Write-Host '$env:GOCACHE = (Resolve-Path .gocache).Path'
  Write-Host '& "C:\Program Files\Go\bin\go.exe" run .'
}

Write-Host ""
Write-Host "Open this URL:" -ForegroundColor Green
Write-Host "http://127.0.0.1:3001/"

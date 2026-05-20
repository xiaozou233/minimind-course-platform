$ErrorActionPreference = "Continue"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "MiniMind V2 environment check" -ForegroundColor Cyan

function Show-CommandVersion {
  param(
    [string]$Name,
    [string]$Command
  )
  Write-Host ""
  Write-Host "[$Name]" -ForegroundColor Yellow
  try {
    Invoke-Expression $Command
  } catch {
    Write-Host "Not available or blocked: $($_.Exception.Message)" -ForegroundColor Red
  }
}

function Show-Port {
  param([int]$Port, [string]$Name)
  $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue |
    Where-Object { $_.State -eq "Listen" } |
    Select-Object -First 1
  if ($connection) {
    Write-Host "$Name port $Port: listening, pid=$($connection.OwningProcess)" -ForegroundColor Green
  } else {
    Write-Host "$Name port $Port: not listening" -ForegroundColor Yellow
  }
}

Show-CommandVersion "Node" "node -v"
Show-CommandVersion "npm" "npm -v"
Show-CommandVersion "Go" '"C:\Program Files\Go\bin\go.exe" version'

Write-Host ""
Show-Port 3000 "Original frontend"
Show-Port 3001 "V2 frontend"
Show-Port 9876 "Backend"

Write-Host ""
Write-Host "Important files:" -ForegroundColor Yellow
@(
  "frontend\src\pages\HomeV2.tsx",
  "frontend\src\data\course.v2.ts",
  "frontend\src\components\BackendStatusBannerV2.tsx",
  "frontend\src\components\SshConfigFormV2.tsx",
  "docs\platform-failure-diagnosis.md",
  "docs\platform-optimization-roadmap.md"
) | ForEach-Object {
  $path = Join-Path $ProjectRoot $_
  if (Test-Path $path) {
    Write-Host "OK  $_" -ForegroundColor Green
  } else {
    Write-Host "MISS $_" -ForegroundColor Red
  }
}

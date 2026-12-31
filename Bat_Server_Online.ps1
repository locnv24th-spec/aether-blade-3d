$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  AETHER BLADE 3D - BAT SERVER SOLO ONLINE TOC DO CAO" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Start Node PvP Server on Port 5066 if not already listening
$portBusy = Get-NetTCPConnection -LocalPort 5066 -State Listen -ErrorAction SilentlyContinue
if (-not $portBusy) {
  Write-Host "[1/3] Dang khoi dong may chu PvP 3D tren cong 5066..." -ForegroundColor Green
  Start-Process -FilePath "node" -ArgumentList "server.js 5066" -WorkingDirectory $Root -WindowStyle Minimized
  Start-Sleep -Seconds 2
} else {
  Write-Host "[1/3] May chu PvP 3D cong 5066 dang chay san." -ForegroundColor Green
}

# 2. Launch Cloudflare Tunnel (QUIC Vietnam/Singapore Edge)
$cfExe = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
if (-not (Test-Path $cfExe)) {
  Write-Host "[LOI] Khong tim thay cloudflared.exe tai $cfExe" -ForegroundColor Red
  Read-Host "Nhan Enter de thoat"
  exit 1
}

$logFile = Join-Path $Root "cloudflared_live.log"
if (Test-Path $logFile) { Remove-Item $logFile -Force }

Write-Host "[2/3] Dang mo duong truyen Cloudflare QUIC toc do cao..." -ForegroundColor Green
$cfProc = Start-Process -FilePath $cfExe -ArgumentList "tunnel --url http://localhost:5066 --no-autoupdate --logfile `"$logFile`"" -PassThru -WindowStyle Minimized

$publicUrl = $null
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Milliseconds 500
  if (Test-Path $logFile) {
    $txt = Get-Content $logFile -Raw -ErrorAction SilentlyContinue
    if ($txt -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
      $publicUrl = $Matches[0]
      break
    }
  }
}

if (-not $publicUrl) {
  Write-Host "[LOI] Khong lay duoc link Cloudflare Tunnel. Kiem tra mang internet!" -ForegroundColor Red
  Read-Host "Nhan Enter de thoat"
  exit 1
}

# 3. Auto-update tunnel_url.txt and AetherBlade3D_Solo_Online.html!
Set-Content -Path (Join-Path $Root "tunnel_url.txt") -Value $publicUrl -Encoding UTF8
$launcherPath = Join-Path $Root "AetherBlade3D_Solo_Online.html"
if (Test-Path $launcherPath) {
  $html = Get-Content $launcherPath -Raw -Encoding UTF8
  $html = [regex]::Replace($html, "const DEFAULT_SERVER_URL = 'https?://[^']+';", "const DEFAULT_SERVER_URL = '$publicUrl';")
  Set-Content -Path $launcherPath -Value $html -Encoding UTF8
}

try { Set-Clipboard -Value $publicUrl } catch {}

Write-Host ""
Write-Host "[3/3] SAN SANG SOLO ONLINE!" -ForegroundColor Green
Write-Host "  Link Choi Ngay : $publicUrl" -ForegroundColor Yellow
Write-Host "  (Da tu dong copy link vao Clipboard & cap nhat file AetherBlade3D_Solo_Online.html!)" -ForegroundColor Cyan
Write-Host ""
Write-Host "GIU CUA SO NAY MO TRONG LUC CHOI SOLO. Dong cua so de tat Tunnel." -ForegroundColor Magenta

try {
  Wait-Process -Id $cfProc.Id
} finally {
  if ($cfProc -and -not $cfProc.HasExited) { Stop-Process -Id $cfProc.Id -Force -ErrorAction SilentlyContinue }
}

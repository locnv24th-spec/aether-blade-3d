$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "  AETHER BLADE 3D - DAY LEN GITHUB & DEPLOY 24/7 TREN RENDER" -ForegroundColor Yellow
Write-Host "==============================================================" -ForegroundColor Cyan

# Check GitHub CLI auth
$auth = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host "[1/3] Dang mo dang nhap GitHub..." -ForegroundColor Yellow
  gh auth login --web -h github.com
}

$ghUser = (gh api user -q .login).Trim()
$repoName = "aether-blade-3d"
$repoUrl = "https://github.com/$ghUser/$repoName"

Write-Host "[1/3] Tai khoan GitHub: $ghUser" -ForegroundColor Green

# Ensure latest changes committed
git add -A
$status = git status --porcelain
if ($status) {
  git commit -m "Deploy Aether Blade 3D 24/7 Online Server"
}

# Create repo if it doesn't exist yet, else push
gh repo view "$ghUser/$repoName" 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host "[2/3] Dang tao kho GitHub $ghUser/$repoName va day code (~130MB, doi 30-60 giay)..." -ForegroundColor Green
  gh repo create $repoName --public --source=. --remote=origin --push
} else {
  Write-Host "[2/3] Kho da ton tai, dang day ban cap nhat len $repoUrl..." -ForegroundColor Green
  $hasOrigin = git remote
  if ($hasOrigin -notcontains "origin") {
    git remote add origin "$repoUrl.git"
  }
  git push -u origin main
}

$renderDeployUrl = "https://render.com/deploy?repo=$repoUrl"
Write-Host ""
Write-Host "[3/3] HOAN TAT DAY CODE LEN GITHUB!" -ForegroundColor Green
Write-Host "  Kho GitHub : $repoUrl" -ForegroundColor Cyan
Write-Host "  Link Render: $renderDeployUrl" -ForegroundColor Yellow
Write-Host ""
Write-Host "Dang mo trang Render 1-Click Deploy (Region: Singapore - Ping thap tai VN)..." -ForegroundColor Magenta
Start-Process $renderDeployUrl

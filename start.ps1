# LLM 프로젝트 — Backend + Frontend 동시 실행 (각 폴더의 start.ps1 호출)
# 사용법: .\start.ps1
# 참고: 상위 폴더의 hakai\run.ps1 과 동일하게 새 PowerShell 창에서 순차 기동

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot

# OneDrive 등 클라우드 동기화 경로에서 uv 하드링크 오류 방지 (backend\start.ps1 과 동일)
$env:UV_LINK_MODE = "copy"

function Start-ServiceScript {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Name,

        [Parameter(Mandatory = $true)]
        [string]$ScriptPath
    )

    if (-not (Test-Path -LiteralPath $ScriptPath)) {
        throw "$Name start script not found: $ScriptPath"
    }

    $workingDirectory = Split-Path -Parent $ScriptPath
    Write-Host "Starting $Name..." -ForegroundColor Cyan

    Start-Process powershell.exe -ArgumentList @(
        "-NoExit",
        "-ExecutionPolicy", "Bypass",
        "-File", "`"$ScriptPath`""
    ) -WorkingDirectory $workingDirectory
}

Write-Host ""
Write-Host "LLM — Backend + Frontend 동시 실행" -ForegroundColor Yellow
Write-Host ""

Start-ServiceScript -Name "backend" -ScriptPath (Join-Path $root "backend\start.ps1")

Start-Sleep -Seconds 2

Start-ServiceScript -Name "frontend" -ScriptPath (Join-Path $root "frontend\start.ps1")

Write-Host ""
Write-Host "Backend과 Frontend가 각각 새 창에서 실행 중입니다." -ForegroundColor Yellow
Write-Host "Backend:  http://127.0.0.1:8000" -ForegroundColor Gray
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Gray

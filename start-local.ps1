# Plan B: run Shagun Diary on this laptop. Usage: .\start-local.ps1 [--user NAME] [--api-only] [--stop] [--reset]
$py = Join-Path $PSScriptRoot "backend\.venv\Scripts\python.exe"
if (-not (Test-Path $py)) {
    Write-Host "Backend venv missing. Run once:  cd backend; py -3.13 -m venv .venv; .venv\Scripts\pip install -r requirements-dev.txt"
    exit 1
}
& $py (Join-Path $PSScriptRoot "backend\scripts\start_local.py") @args
exit $LASTEXITCODE

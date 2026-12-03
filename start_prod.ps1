$ErrorActionPreference = "Stop"

Write-Host "Building ALANKAAR frontend production bundle..." -ForegroundColor Cyan
Push-Location frontend
npm ci
npm run build
Pop-Location

Write-Host "Starting ALANKAAR unified production server on http://0.0.0.0:8000 ..." -ForegroundColor Green
Push-Location backend
$env:ALANKAAR_ENV = "production"
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
Pop-Location

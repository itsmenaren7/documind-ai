# DocuMind AI — Full Local Verification Script
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH

function Assert-ExitCode([string]$StepName) {
    if ($LASTEXITCODE -ne 0) {
        throw "$StepName failed with exit code $LASTEXITCODE"
    }
}

Write-Host "=== 1. Backend Lint & Typecheck ==="
Push-Location (Join-Path $Root "backend")
.\.venv\Scripts\ruff.exe check app tests; Assert-ExitCode "Ruff"
.\.venv\Scripts\mypy.exe app; Assert-ExitCode "Mypy"

Write-Host "=== 2. Backend Pytest & Coverage ==="
.\.venv\Scripts\python.exe -m pytest --cov=app --cov-report=term-missing -v; Assert-ExitCode "Pytest"
.\.venv\Scripts\pip-audit.exe; Assert-ExitCode "pip-audit"
Pop-Location

Write-Host "=== 3. Frontend Typecheck, Lint, Unit Tests & Build ==="
Push-Location (Join-Path $Root "frontend")
npm.cmd run typecheck; Assert-ExitCode "tsc"
npm.cmd run lint; Assert-ExitCode "eslint"
npm.cmd test; Assert-ExitCode "vitest"
npm.cmd run build; Assert-ExitCode "vite build"
Pop-Location

Write-Host "=== 4. Playwright Browser E2E ==="
& (Join-Path $PSScriptRoot "run_e2e.ps1"); Assert-ExitCode "Playwright E2E"
Write-Host "ALL CHECKS PASSED!"

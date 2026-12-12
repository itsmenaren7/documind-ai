$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$TempDir = Join-Path $env:TEMP ("documind_e2e_" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $TempDir | Out-Null

$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
$BackendPy = Join-Path $Root "backend\.venv\Scripts\python.exe"
$BackendDir = Join-Path $Root "backend"
$FrontendDir = Join-Path $Root "frontend"

$env:APP_ENV = "testing"
$env:DATABASE_URL = "sqlite:///$($TempDir -replace '\\','/')/e2e.db"
$env:UPLOAD_DIR = "$TempDir\uploads"
$env:LLM_PROVIDER = "mock"
$env:EMBEDDING_PROVIDER = "mock"
$env:TASK_BACKEND = "local"
$env:JWT_SECRET_KEY = "e2e-test-secret-key-with-at-least-32-characters"

$BackendProc = $null
$FrontendProc = $null

try {
    $BackendProc = Start-Process -FilePath $BackendPy -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" -WorkingDirectory $BackendDir -PassThru -WindowStyle Hidden
    $FrontendProc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "npm.cmd run dev -- --host 127.0.0.1 --port 5173" -WorkingDirectory $FrontendDir -PassThru -WindowStyle Hidden

    $ready = $false
    for ($i = 0; $i -lt 40; $i++) {
        try {
            $h = Invoke-WebRequest -Uri "http://127.0.0.1:8000/health" -UseBasicParsing -TimeoutSec 2
            $f = Invoke-WebRequest -Uri "http://127.0.0.1:5173/" -UseBasicParsing -TimeoutSec 2
            if ($h.StatusCode -eq 200 -and $f.StatusCode -eq 200) {
                $ready = $true
                break
            }
        } catch {
            Start-Sleep -Milliseconds 500
        }
    }

    if (-not $ready) {
        throw "Servers failed to become ready within timeout."
    }

    Push-Location $FrontendDir
    npx.cmd playwright test --reporter=list
    $exitCode = $LASTEXITCODE
    Pop-Location
    if ($exitCode -ne 0) {
        exit $exitCode
    }
}
finally {
    if ($FrontendProc -and -not $FrontendProc.HasExited) {
        taskkill /PID $FrontendProc.Id /T /F | Out-Null
    }
    if ($BackendProc -and -not $BackendProc.HasExited) {
        taskkill /PID $BackendProc.Id /T /F | Out-Null
    }
    Remove-Item -Recurse -Force $TempDir -ErrorAction SilentlyContinue
}

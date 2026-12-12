<#
.SYNOPSIS
Starts the CoupleTravel UI (Vite dev server) in a new PowerShell window.

.DESCRIPTION
Checks Node, installs packages when node_modules is missing, creates .env from .env.example,
and starts the dev server on a fixed port. The Gateway allows only the origin http://localhost:5173,
so the script uses --strictPort and opens the localhost URL (not 127.0.0.1).

.EXAMPLE
.\start-ui.ps1

.EXAMPLE
.\start-ui.ps1 -NoBrowser
#>
param(
    [ValidateRange(1024, 65535)]
    [int]$Port = 5173,

    [string]$GatewayUrl = "http://localhost:8080",

    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Write-Step($message) {
    Write-Host "`n==> $message" -ForegroundColor Cyan
}

function Test-Url($url) {
    try {
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3
        return $response.StatusCode -eq 200
    }
    catch {
        return $false
    }
}

try {
    Write-Step "Checking Node and npm"
    if (-not (Get-Command node -ErrorAction SilentlyContinue) -or
        -not (Get-Command npm -ErrorAction SilentlyContinue)) {
        throw "Node.js and npm are required. Install Node.js 22.12 or newer."
    }

    $nodeVersion = [version](((& node --version) -replace '^v', '') -replace '[^\d.].*$', '')
    if ($nodeVersion -lt [version]"22.12.0") {
        throw "Node.js $nodeVersion found. This project needs 22.12.0 or newer."
    }
    Write-Host "Node.js $nodeVersion" -ForegroundColor Green

    if (-not (Test-Path "node_modules" -PathType Container)) {
        Write-Step "Installing packages (npm ci)"
        & npm ci
        if ($LASTEXITCODE -ne 0) {
            throw "npm ci failed."
        }
    }

    if (-not (Test-Path ".env" -PathType Leaf)) {
        if (-not (Test-Path ".env.example" -PathType Leaf)) {
            throw "Both .env and .env.example are missing."
        }
        Copy-Item ".env.example" ".env"
        Write-Host "Created .env from .env.example." -ForegroundColor Yellow
    }

    Write-Step "Checking port $Port"
    $busy = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if ($busy) {
        $owner = Get-Process -Id $busy.OwningProcess -ErrorAction SilentlyContinue
        $name = if ($owner) { "$($owner.ProcessName) (PID $($owner.Id))" } else { "PID $($busy.OwningProcess)" }
        throw "Port $Port is already in use by $name. The Gateway CORS allows only http://localhost:5173, so the UI must use this exact port."
    }

    Write-Step "Checking the Gateway at $GatewayUrl"
    if (Test-Url "$GatewayUrl/health") {
        Write-Host "Gateway answers." -ForegroundColor Green
    }
    else {
        Write-Host "Gateway does not answer. The search form needs it. Start the middle tier with start-middle-tier.ps1 in the TravelAgentService folder." -ForegroundColor Yellow
    }

    Write-Step "Starting the dev server in a new window"
    $command = "`$Host.UI.RawUI.WindowTitle = 'CoupleTravel UI'; npm run dev -- --port $Port --strictPort"
    $window = Start-Process -FilePath "powershell.exe" `
        -ArgumentList @("-NoExit", "-NoProfile", "-Command", $command) `
        -WorkingDirectory $PSScriptRoot `
        -PassThru

    $deadline = (Get-Date).AddSeconds(30)
    $ready = $false
    while ((Get-Date) -lt $deadline) {
        if ($window.HasExited) {
            throw "The dev server window closed early. Run 'npm run dev' to see the error."
        }
        if (Test-Url "http://127.0.0.1:$Port") {
            $ready = $true
            break
        }
        Start-Sleep -Seconds 1
    }

    if (-not $ready) {
        throw "The dev server did not answer on port $Port within 30 seconds. Check the 'CoupleTravel UI' window."
    }

    # Use localhost, not 127.0.0.1. The Gateway CORS allows the origin http://localhost:5173 only.
    $url = "http://localhost:$Port"
    Write-Host "`nUI is running: $url (window PID $($window.Id))" -ForegroundColor Green
    Write-Host "Stop: close the 'CoupleTravel UI' window, or press Ctrl+C in it."

    if (-not $NoBrowser) {
        Start-Process $url
    }
}
catch {
    Write-Host "`nFAILED: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

@echo off
REM ============================================================
REM start-frontend.bat - Nexus Protocol Frontend Starter
REM Run this from the project root directory.
REM ============================================================

echo [*] Starting Nexus Protocol Frontend (Vite dev server)...
echo [*] Frontend URL: http://localhost:5173
echo.

cd /d "%~dp0"

if not exist "node_modules" (
    echo [INFO] node_modules not found. Running npm install first...
    npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed. Please check your Node.js installation.
        pause
        exit /b 1
    )
)

npm run dev

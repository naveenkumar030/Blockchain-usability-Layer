@echo off
REM ============================================================
REM start-backend.bat - Nexus Protocol Backend Starter
REM Run this from the project root directory.
REM ============================================================

echo [*] Starting Nexus Protocol Backend...
echo [*] Backend URL: http://localhost:8000
echo [*] API Docs:    http://localhost:8000/docs
echo.

cd /d "%~dp0backend"

if not exist "venv\Scripts\python.exe" (
    echo [ERROR] Python virtual environment not found at backend\venv\
    echo [INFO]  Run the following to create it:
    echo         cd backend
    echo         python -m venv venv
    echo         venv\Scripts\python.exe -m pip install -r requirements.txt
    pause
    exit /b 1
)

venv\Scripts\python.exe -m uvicorn main:app --reload --host 0.0.0.0 --port 8000

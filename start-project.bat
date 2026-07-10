@echo off
REM ============================================================
REM start-project.bat - Nexus Protocol Full Stack Starter
REM Opens backend and frontend in separate terminal windows.
REM Run this from the project root directory.
REM ============================================================

echo [*] Launching Nexus Protocol (Backend + Frontend)...
echo.
echo [*] Backend will open at: http://localhost:8000
echo [*] Frontend will open at: http://localhost:5173
echo [*] API Docs:              http://localhost:8000/docs
echo.

REM Open backend in a new terminal window
start "Nexus Backend" cmd /k "cd /d %~dp0 && start-backend.bat"

REM Small delay so backend can begin loading before frontend starts
timeout /t 3 /nobreak >nul

REM Open frontend in another new terminal window
start "Nexus Frontend" cmd /k "cd /d %~dp0 && start-frontend.bat"

echo [*] Both terminals are now open. Press any key to close this launcher.
pause

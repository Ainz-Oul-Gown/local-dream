@echo off
setlocal
cd /d "%~dp0"

echo.
echo ===================================================
echo   Local Dream Web UI v3.0.0-alpha.7 Launcher
echo ===================================================
echo.

call npm -v >nul 2>&1
if errorlevel 1 goto NO_NODE

if exist "node_modules\.bin\tsx.cmd" goto START_SERVER
if exist "node_modules\.bin\tsx" goto START_SERVER

echo [1/2] First run: installing dependencies (npm install)...
echo Please wait about 1 minute...
echo.
call npm install --legacy-peer-deps
if errorlevel 1 goto INSTALL_ERROR

:START_SERVER
echo [2/2] Starting Local Dream Studio Server (React + Express + NPU Proxy)...
echo.
echo ===================================================
echo   Web UI URL: http://localhost:3000
echo   Keep this window open while working!
echo ===================================================
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
call npm run dev
goto END

:NO_NODE
echo [ERROR] Node.js was not found on this computer!
echo.
echo 1. Download and install Node.js (LTS): https://nodejs.org
echo 2. Restart start.bat after installation.
goto END

:INSTALL_ERROR
echo.
echo [ERROR] Failed to install dependencies via npm install.
goto END

:END
echo.
echo Press any key to exit...
pause >nul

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

echo [1/2] Installing dependencies (npm install)...
call npm install --legacy-peer-deps
if errorlevel 1 goto INSTALL_ERROR

:START_SERVER
echo [2/2] Starting Local Dream Studio Server (React + Express + NPU Proxy)...
echo Web UI URL: http://localhost:3000
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
call npm run dev
goto END

:NO_NODE
echo [ERROR] Node.js not found!
echo Download and install Node.js: https://nodejs.org
goto END

:INSTALL_ERROR
echo [ERROR] Failed to install dependencies.
goto END

:END
echo.
pause

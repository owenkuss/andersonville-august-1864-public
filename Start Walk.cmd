@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 LTS from https://nodejs.org/ and reopen this file.
  if /i not "%~1"=="--build-only" pause
  exit /b 1
)
if not exist "node_modules\vite\bin\vite.js" (
  echo Installing the project dependencies from npm.
  call npm.cmd ci
  if errorlevel 1 goto failed
)
echo Building the walk from this checkout.
call npm.cmd run build
if errorlevel 1 goto failed
if /i "%~1"=="--build-only" exit /b 0
echo Keep this window open while walking. Press Ctrl+C to stop.
call npm.cmd run preview -- --open
if errorlevel 1 goto failed
exit /b 0
:failed
echo The walk could not start. See README.md for help.
if /i not "%~1"=="--build-only" pause
exit /b 1

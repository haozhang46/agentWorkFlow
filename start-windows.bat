@echo off
setlocal
cd /d "%~dp0"

where docker >nul 2>nul
if errorlevel 1 (
  echo Docker Desktop is required. Install it from https://www.docker.com/products/docker-desktop/
  echo Then reopen this window and run start-windows.bat again.
  pause
  exit /b 1
)

docker info >nul 2>nul
if errorlevel 1 (
  echo Docker Desktop is installed but not running. Start Docker Desktop, wait until it is ready, then run this again.
  pause
  exit /b 1
)

if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
)

if not exist "config\workflows.json" (
  copy /Y "config\workflows.example.json" "config\workflows.json" >nul
)

echo Building and starting Chat Desk on http://127.0.0.1:3847 ...
docker compose up -d --build
if errorlevel 1 (
  echo Failed to start. Check Docker Desktop logs.
  pause
  exit /b 1
)

echo.
echo Chat Desk is up: http://127.0.0.1:3847
echo Sample workflows work without Dify.
echo.
echo To add real Dify + LLM later:
echo   1. powershell -ExecutionPolicy Bypass -File scripts\setup-dify.ps1
echo   2. cd docker\dify\docker ^&^& docker compose up -d
echo   3. Open http://localhost/install  ^(LLM API key goes into Dify Settings^)
echo   4. Put the app API key into config\workflows.json
echo.
start "" "http://127.0.0.1:3847"
pause

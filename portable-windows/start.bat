@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "NODE_VER=22.14.0"
set "NODE_DIR=%cd%\runtime\node-v%NODE_VER%-win-x64"
set "NODE_EXE=%NODE_DIR%\node.exe"
set "NPM_CMD=%NODE_DIR%\npm.cmd"
set "ZIP_NAME=node-v%NODE_VER%-win-x64.zip"
set "ZIP_PATH=%cd%\runtime\%ZIP_NAME%"
set "NODE_URL=https://nodejs.org/dist/v%NODE_VER%/%ZIP_NAME%"

where curl >nul 2>nul
if errorlevel 1 (
  echo This script needs curl.exe ^(Windows 10+ includes it^).
  pause
  exit /b 1
)

if not exist "%NODE_EXE%" (
  echo.
  echo No system Node/Docker needed.
  echo Downloading portable Node.js %NODE_VER% once...
  mkdir runtime 2>nul
  curl -L --fail --retry 3 -o "%ZIP_PATH%" "%NODE_URL%"
  if errorlevel 1 (
    echo Download failed. Check network / proxy, then retry.
    pause
    exit /b 1
  )
  tar -xf "%ZIP_PATH%" -C runtime
  if errorlevel 1 (
    powershell -NoProfile -Command "Expand-Archive -Force '%ZIP_PATH%' '%cd%\runtime'"
  )
  if not exist "%NODE_EXE%" (
    echo Failed to unpack Node runtime.
    pause
    exit /b 1
  )
  del /f /q "%ZIP_PATH%" 2>nul
)

cd /d "%~dp0\.."

if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
)

if not exist "config\workflows.json" (
  copy /Y "config\workflows.example.json" "config\workflows.json" >nul
)

if not exist "node_modules\" (
  echo Installing dependencies ^(first run only^)...
  call "%NPM_CMD%" ci
  if errorlevel 1 (
    echo npm ci failed.
    pause
    exit /b 1
  )
)

if not exist ".next\BUILD_ID" (
  echo Building app ^(first run only^)...
  call "%NPM_CMD%" run build
  if errorlevel 1 (
    echo Build failed.
    pause
    exit /b 1
  )
)

echo.
echo Starting Chat Desk at http://127.0.0.1:3847
echo Sample mode works with empty apiKey in config\workflows.json
echo For real LLM: use Dify Cloud, put App API Key into config\workflows.json
echo.
start "" "http://127.0.0.1:3847"
call "%NPM_CMD%" run start
pause

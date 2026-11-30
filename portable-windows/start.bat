@echo off
setlocal
cd /d "%~dp0\.."

set "NODE_DIR=%~dp0node"
set "NODE_EXE=%NODE_DIR%\node.exe"
set "NODE_VER=v22.20.0"
set "NODE_ZIP=node-%NODE_VER%-win-x64.zip"
set "NODE_URL=https://nodejs.org/dist/%NODE_VER%/%NODE_ZIP%"

if not exist "%NODE_EXE%" (
  echo Downloading portable Node %NODE_VER% ...
  powershell -NoProfile -Command ^
    "Invoke-WebRequest -Uri '%NODE_URL%' -OutFile '%~dp0%NODE_ZIP%'; Expand-Archive -Path '%~dp0%NODE_ZIP%' -DestinationPath '%~dp0'; if (Test-Path '%~dp0node-%NODE_VER%-win-x64') { if (Test-Path '%NODE_DIR%') { Remove-Item -Recurse -Force '%NODE_DIR%' }; Rename-Item '%~dp0node-%NODE_VER%-win-x64' 'node' }; Remove-Item '%~dp0%NODE_ZIP%' -Force"
  if not exist "%NODE_EXE%" (
    echo Failed to prepare portable Node.
    pause
    exit /b 1
  )
)

set "PATH=%NODE_DIR%;%PATH%"
"%NODE_EXE%" -e "try{require('child_process').execSync('corepack enable',{stdio:'inherit'})}catch(e){}"
call "%NODE_DIR%\corepack.cmd" enable >nul 2>&1
call pnpm --version >nul 2>&1
if errorlevel 1 (
  call "%NODE_DIR%\corepack.cmd" prepare pnpm@9.15.9 --activate
)

echo Installing dependencies...
call pnpm install
if errorlevel 1 (
  echo pnpm install failed.
  pause
  exit /b 1
)

echo Starting create-dddfe chat desk on http://127.0.0.1:3847
call pnpm dev -- --host 127.0.0.1 --port 3847
pause

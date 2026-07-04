@echo off
setlocal
cd /d "%~dp0"
title Shiku Heritage Showcase

set "CODEX_NODE=C:\Users\HP\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin"
set "CODEX_BIN=C:\Users\HP\.cache\codex-runtimes\codex-primary-runtime\dependencies\bin"
if exist "%CODEX_NODE%\node.exe" set "PATH=%CODEX_NODE%;%CODEX_BIN%;%PATH%"

echo.
echo ========================================
echo   Shiku Heritage Showcase
echo ========================================
echo.
echo Starting Vite dev server...
echo Browser will open: http://localhost:5173/
echo.

where pnpm >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:5173/"
  pnpm dev
  goto :end
)

if exist "%CODEX_BIN%\pnpm.cmd" (
  start "" "http://localhost:5173/"
  "%CODEX_BIN%\pnpm.cmd" dev
  goto :end
)

where npm >nul 2>nul
if %errorlevel%==0 (
  echo pnpm was not found. Using npm instead.
  start "" "http://localhost:5173/"
  npm run dev
  goto :end
)

echo.
echo Node.js / pnpm / npm was not found.
echo Please install Node.js first, then run npm install or pnpm install in this folder.
echo.
pause

:end
endlocal

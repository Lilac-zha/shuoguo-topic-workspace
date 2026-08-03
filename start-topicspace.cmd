@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [硕果] 未找到 Node.js，请先安装 Node.js 22.5 或更高版本。
  pause
  exit /b 1
)
start "" http://127.0.0.1:4173
node src/server.mjs
pause

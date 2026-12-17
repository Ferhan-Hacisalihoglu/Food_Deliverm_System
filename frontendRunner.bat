@echo off
setlocal

cd /d "%~dp0frontend"
if errorlevel 1 (
  echo Frontend klasoru bulunamadi.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Paketler yukleniyor...
  call npm install
  if errorlevel 1 (
    echo npm install basarisiz oldu.
    pause
    exit /b 1
  )
)

echo Frontend baslatiliyor: http://127.0.0.1:5173
call npm run dev
pause

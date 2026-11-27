@echo off
start "auth" /d "%~dp0backend\auth" cmd /k npm run dev
start "utils" /d "%~dp0backend\utils" cmd /k npm run dev
start "utils" /d "%~dp0backend\restaurant" cmd /k npm run dev
@echo off
title MHT CET Choice Filling Automation Portal (Rounds 1-4)
cd /d "%~dp0"
echo ========================================================
echo   MHT CET Choice Filling Automation - Rounds 1 to 4
echo   Installing dependencies (first time only)...
echo ========================================================
call npm install
echo.
echo ========================================================
echo   Starting CET Server at http://localhost:3000
echo ========================================================
start http://localhost:3000
call npm run start
pause

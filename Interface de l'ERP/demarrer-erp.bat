@echo off
chcp 65001 >nul
title ERP HBC - portail (port 3001)
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js est introuvable. Installez-le ou demandez au service Informatique. & pause & exit /b 1)
if not exist node_modules (
  echo Premiere installation des modules, patientez...
  call npm install || (echo L installation a echoue. & pause & exit /b 1)
)
echo.
echo ERP HBC : http://127.0.0.1:3001  (GestiStock doit etre lance)
echo Fermez cette fenetre pour arreter l ERP.
echo.
start "" http://127.0.0.1:3001
call npx vite
pause

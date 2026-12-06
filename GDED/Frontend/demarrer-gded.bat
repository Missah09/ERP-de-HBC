@echo off
chcp 65001 >nul
title GDED HBC (port 3002)
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js est introuvable. Installez-le ou demandez au service Informatique. & pause & exit /b 1)
if not exist node_modules (
  echo Premiere installation des modules, patientez...
  call npm install || (echo L installation a echoue. & pause & exit /b 1)
)
echo.
echo GDED : http://127.0.0.1:3002
echo Version de demonstration : choisissez le compte dans "Voir en tant que" en bas du menu.
echo Fermez cette fenetre pour arreter le GDED.
echo.
start "" http://127.0.0.1:3002
call npx vite
pause

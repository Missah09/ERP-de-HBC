@echo off
chcp 65001 >nul
setlocal
title Recuperer les corrections de GestiStock (main) dans ERP de HBC
rem Ramene dans l'atelier (portail-erp) les corrections publiees sur main depuis "Gestion de Stock" (07/12/2026).
rem A lancer apres chaque publication de GestiStock, puis envoyer-sur-github.bat.
rem Ne modifie JAMAIS main ni le site en ligne.
cd /d "%~dp0"
for /f "delims=" %%b in ('git branch --show-current') do set "BRANCHE=%%b"
if /i not "%BRANCHE%"=="portail-erp" (echo Ce dossier n'est pas sur portail-erp. & pause & exit /b 1)
git diff --quiet && git diff --cached --quiet || (echo Des changements ne sont pas encore envoyes : lancez d'abord envoyer-sur-github.bat. & pause & exit /b 1)
echo Recuperation de main depuis GitHub...
git fetch origin main || (echo Connexion a GitHub impossible. & pause & exit /b 1)
git merge --no-edit origin/main
if errorlevel 1 (
  git merge --abort
  echo.
  echo Les deux versions se contredisent sur certains fichiers : rien n'a ete change. Prevenez Claude.
  pause & exit /b 1
)
echo.
echo Corrections de GestiStock recuperees. Lancez maintenant envoyer-sur-github.bat pour les enregistrer sur portail-erp.
pause

@echo off
chcp 65001 >nul
setlocal
title Envoi sur GitHub - branche portail-erp
rem Envoie ERP de HBC sur la branche portail-erp (07/12/2026).
rem   - Montre les changements et demande O avant d'envoyer.
rem   - Message : outils\message-commit.txt s'il existe (puis efface), sinon il est demande.
rem   - La branche main (site en ligne) n'est jamais touchee par ce script.
cd /d "%~dp0"
where git >nul 2>nul || (echo Git est introuvable sur ce PC. & pause & exit /b 1)

for /f "delims=" %%b in ('git branch --show-current') do set "BRANCHE=%%b"
if /i not "%BRANCHE%"=="portail-erp" (
  echo Ce dossier est sur la branche "%BRANCHE%" et non portail-erp : rien n'est envoye.
  pause & exit /b 1
)

echo Mise a jour depuis GitHub...
git pull --ff-only origin portail-erp || (echo La branche sur GitHub a change de son cote : prevenez Claude avant d'envoyer. & pause & exit /b 1)

git add -A
git diff --cached --quiet && (echo Rien de nouveau a envoyer. & pause & exit /b 0)
echo.
echo Changements prets a etre envoyes :
git status --short | more
echo.
set /p OK="Envoyer sur GitHub (branche portail-erp) ? Tapez O puis Entree : "
if /i not "%OK%"=="O" (git reset -q & echo Rien n'a ete envoye. & pause & exit /b 0)

if exist "outils\message-commit.txt" (
  git commit -q -F "outils\message-commit.txt" || (pause & exit /b 1)
  del "outils\message-commit.txt"
) else (
  set /p MSG="Decrivez en une phrase ce qui a change : "
  call git commit -q -m "%%MSG%%" || (pause & exit /b 1)
)
git push origin portail-erp || (echo L'envoi a echoue ^(connexion ou identifiants GitHub^). & pause & exit /b 1)
echo.
echo Envoye sur la branche portail-erp. Le site en ligne ^(main^) ne change pas.
pause

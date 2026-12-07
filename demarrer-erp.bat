@echo off
chcp 65001 >nul
rem ERP HBC en local : UN seul serveur, UNE seule adresse (07/12/2026).
rem   http://127.0.0.1:8000/        accueil de l'ERP (connexion, tuiles)
rem   http://127.0.0.1:8000/stock/  GestiStock      http://127.0.0.1:8000/gded/  GDED
rem Au demarrage, les interfaces sont reconstruites (quelques secondes) pour prendre les dernieres modifications.
rem Premiere fois : lancez d'abord installer-erp-local.bat.
rem Pour arreter : fermez la fenetre "ERP HBC - serveur".
cd /d "%~dp0"
if not exist "backend\venv\Scripts\python.exe" (echo Lancez d'abord installer-erp-local.bat. & pause & exit /b 1)

echo Construction des interfaces...
for %%A in ("Interface de l'ERP" "frontend" "GDED\Frontend") do (
  echo   - %%~A
  pushd "%%~A"
  if not exist node_modules call npm install --no-audit --no-fund --loglevel=error
  call npm run build --silent >nul 2>"%TEMP%\erp-construction.txt"
  if errorlevel 1 (
    echo     ECHEC de la construction de %%~A :
    type "%TEMP%\erp-construction.txt"
    popd
    pause
    exit /b 1
  )
  popd
)

start "ERP HBC - serveur (ne pas fermer)" cmd /k "set "REQUESTS_CA_BUNDLE=" && set "CURL_CA_BUNDLE=" && set "SSL_CERT_FILE=" && set "PIP_CERT=" && cd /d "%~dp0backend" && call venv\Scripts\activate && python manage.py migrate --noinput && python manage.py runserver 127.0.0.1:8000"
echo Demarrage du serveur... le navigateur va s'ouvrir sur l'accueil de l'ERP.
timeout /t 6 /nobreak >nul
start "" http://127.0.0.1:8000/

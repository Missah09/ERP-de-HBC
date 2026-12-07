@echo off
rem Installation du poste de developpement de l'ERP HBC (une seule fois). Voir outils\installer-erp-local.ps1.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0outils\installer-erp-local.ps1"

@echo off
chcp 65001 >nul
rem Retire "GDED\GDED HBC.txt" de GitHub (le fichier reste sur le PC, copie aussi dans GDED\Docs),
rem puis envoie le tout sur portail-erp avec envoyer-sur-github.bat. A lancer une seule fois (07/12/2026).
cd /d "%~dp0"
git rm --cached -q --ignore-unmatch "GDED/GDED HBC.txt"
call envoyer-sur-github.bat

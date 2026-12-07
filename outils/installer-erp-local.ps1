# Installation du poste de developpement de l'ERP HBC (a lancer une seule fois) - 07/12/2026.
# - Python : environnement backend\venv + modules.
# - Base locale separee erp_dev (PostgreSQL du PC), remplie avec une copie des donnees de GestiStock local
#   (comptes, departements, articles...). La base de GestiStock et Neon ne sont pas modifiees.
# - Modules des interfaces (accueil, GestiStock, GDED).
# Rien n'est envoye sur GitHub. Le dossier "Gestion de Stock" est seulement lu.

$ErrorActionPreference = 'Continue'
$Racine  = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Backend = Join-Path $Racine 'backend'
$Gs      = Join-Path (Split-Path -Parent $Racine) 'Gestion de Stock'
$Py      = Join-Path $Backend 'venv\Scripts\python.exe'

function Fin($code, $texte) {
  Write-Host ''
  if ($texte) { Write-Host $texte -ForegroundColor $(if ($code -eq 0) { 'Green' } else { 'Red' }) }
  Read-Host 'Appuyez sur Entree pour fermer' | Out-Null
  exit $code
}
function Etape($t) { Write-Host ''; Write-Host $t -ForegroundColor Cyan }

# Reglage du PC installe avec PostgreSQL qui gene pip (voir outils\installer-modules.bat) : ignore ici seulement.
$env:REQUESTS_CA_BUNDLE = $null; $env:CURL_CA_BUNDLE = $null; $env:SSL_CERT_FILE = $null; $env:PIP_CERT = $null
# Python en UTF-8 : sinon, sous Windows, la copie des donnees echoue sur des caracteres comme la fleche (07/12/2026).
$env:PYTHONUTF8 = '1'

foreach ($outil in 'python', 'npm') {
  if (-not (Get-Command $outil -ErrorAction SilentlyContinue)) { Fin 1 "$outil est introuvable sur ce PC." }
}

Etape '1/5  Python : environnement et modules ...'
if (-not (Test-Path $Py)) { python -m venv (Join-Path $Backend 'venv'); if ($LASTEXITCODE -ne 0) { Fin 1 'Creation de l''environnement Python impossible.' } }
& $Py -m pip install -q --disable-pip-version-check -r (Join-Path $Backend 'requirements.txt')
if ($LASTEXITCODE -ne 0) { Fin 1 'Installation des modules Python impossible (Internet ?).' }

Etape '2/5  Reglages : backend\.env (copie de celui de GestiStock, base erp_dev) ...'
$Env = Join-Path $Backend '.env'
if (-not (Test-Path $Env)) {
  $EnvGs = Join-Path $Gs 'backend\.env'
  if (-not (Test-Path $EnvGs)) { Fin 1 "Fichier introuvable : $EnvGs" }
  $lignes = Get-Content $EnvGs | Where-Object { $_ -notmatch '^\s*DB_NAME\s*=' }
  $lignes += 'DB_NAME=erp_dev'
  $lignes | Set-Content -Encoding ascii $Env
  Write-Host '  backend\.env cree (base erp_dev).'
} else { Write-Host '  backend\.env existe deja : garde tel quel.' }

Etape '3/5  Base erp_dev ...'
$Script = Join-Path $env:TEMP 'erp-creer-base.py'
@'
import sys
from pathlib import Path
from dotenv import dotenv_values
import psycopg
from psycopg import sql
v = dotenv_values(Path(sys.argv[1]))
cible = v.get('DB_NAME') or 'erp_dev'
p = dict(user=v.get('DB_USER', 'gestistock'), password=v.get('DB_PASSWORD', ''),
         host=v.get('DB_HOST', '127.0.0.1'), port=v.get('DB_PORT', '5432'))
with psycopg.connect(dbname='gestistock', autocommit=True, **p) as c:
    existe = c.execute('select 1 from pg_database where datname = %s', (cible,)).fetchone()
    if not existe:
        c.execute(sql.SQL('create database {}').format(sql.Identifier(cible)))
# Base vide (premiere installation, ou copie precedente interrompue) : il faut copier les donnees.
with psycopg.connect(dbname=cible, autocommit=True, **p) as c:
    table = c.execute("select to_regclass('public.auth_user')").fetchone()[0]
    comptes = c.execute('select count(*) from auth_user').fetchone()[0] if table else 0
print('A_REMPLIR' if comptes == 0 else 'REMPLIE')
'@ | Set-Content -Encoding ascii $Script
$res = & $Py $Script $Env
if ($LASTEXITCODE -ne 0) { Fin 1 'Creation de la base erp_dev impossible (PostgreSQL arrete ? droits de l''utilisateur gestistock ?).' }
Write-Host "  Base erp_dev : $res"

if ($res -match 'A_REMPLIR') {
  Etape '4/5  Copie des donnees de GestiStock local vers erp_dev ...'
  $Donnees = Join-Path $Backend 'donnees'
  New-Item -ItemType Directory -Force -Path $Donnees | Out-Null
  $Json = Join-Path $Donnees 'copie-gestistock-pour-erp-dev.json'
  $PyGs = Join-Path $Gs 'backend\venv\Scripts\python.exe'
  Push-Location (Join-Path $Gs 'backend')
  & $PyGs manage.py dumpdata --natural-foreign --natural-primary -e contenttypes -e auth.permission -e admin.logentry -e sessions -o $Json
  $ok = $LASTEXITCODE; Pop-Location
  if ($ok -ne 0) { Fin 1 'Lecture des donnees de GestiStock impossible.' }
  Push-Location $Backend
  & $Py manage.py migrate --noinput
  if ($LASTEXITCODE -ne 0) { Pop-Location; Fin 1 'Preparation des tables de erp_dev impossible.' }
  & $Py manage.py loaddata $Json
  $ok = $LASTEXITCODE; Pop-Location
  if ($ok -ne 0) { Fin 1 'Copie des donnees dans erp_dev impossible.' }
  Write-Host '  Donnees copiees (comptes, departements, articles, demandes...).'
} else {
  Etape '4/5  Base erp_dev deja remplie (comptes presents) : rien a copier.'
}

Etape '5/5  Modules des interfaces (accueil, GestiStock, GDED) ...'
foreach ($d in "Interface de l'ERP", 'frontend', 'GDED\Frontend') {
  $dossier = Join-Path $Racine $d
  Write-Host "  - $d"
  Push-Location $dossier
  if (Test-Path 'package-lock.json') { npm ci --no-audit --no-fund --loglevel=error } else { npm install --no-audit --no-fund --loglevel=error }
  $ok = $LASTEXITCODE; Pop-Location
  if ($ok -ne 0) { Fin 1 "Installation des modules de $d impossible (Internet ?)." }
}

Fin 0 'Installation terminee. Lancez maintenant demarrer-erp.bat.'

# Organisation du developpement de l'ERP HBC (07/12/2026).
# Cree Bureau\ERP de HBC (copie de la branche portail-erp) et y range les dossiers des applications
# qui sont aujourd'hui sur le Bureau, dans <Application>\Docs.
# - Les dossiers du Bureau sont COPIES, pas deplaces : les originaux restent en place.
# - Rien n'est envoye sur GitHub.
# - Le dossier "Gestion de Stock" n'est pas touche.

$ErrorActionPreference = 'Stop'
$Depot   = 'https://github.com/Missah09/ERP-de-HBC.git'
$Branche = 'portail-erp'
$Ici     = Split-Path -Parent $MyInvocation.MyCommand.Path
$Bureau  = Split-Path -Parent $Ici
$Erp     = Join-Path $Bureau 'ERP de HBC'

function Pause-Fin($code) { Write-Host ''; Read-Host 'Appuyez sur Entree pour fermer' | Out-Null; exit $code }

if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Write-Host 'Git est introuvable sur ce PC.' -ForegroundColor Red; Pause-Fin 1 }
if (Test-Path $Erp) {
  Write-Host "Le dossier existe deja : $Erp" -ForegroundColor Yellow
  Write-Host 'Rien n''a ete fait. Renommez ou supprimez-le pour recommencer.'
  Pause-Fin 1
}

# Dossiers du Bureau -> nom du dossier de l'application dans ERP de HBC (noms des tuiles de l'accueil).
$Applications = [ordered]@{
  'Agenda HBC'                               = 'Agenda HBC'
  'Comité HBC'                               = 'Comité HBC'
  'Daily Reporting (maintenance)'            = 'Daily Reporting'
  'Employés Terrain'                         = 'Employés Terrain'
  'Gestion des Incidents'                    = 'Gestion Incidents'
  'Gestion Parc auto-moto + suivi entretien' = 'Parc Auto-Moto'
  'GestiRH'                                  = 'GestiRH'
  'GPS Tracking'                             = 'GPS Tracking'
  'Reporting Terrain'                        = 'Reporting Terrain'
  'Site web'                                 = 'Site Web HBC'
}

Write-Host ''
Write-Host "1/3  Copie de la branche $Branche dans $Erp ..." -ForegroundColor Cyan
git clone --branch $Branche $Depot "$Erp"
if ($LASTEXITCODE -ne 0) { Write-Host 'Le telechargement du depot a echoue.' -ForegroundColor Red; Pause-Fin 1 }

if (-not (Test-Path (Join-Path $Erp "Interface de l'ERP"))) {
  Write-Host ''
  Write-Host "La branche $Branche n'a pas encore le dossier ""Interface de l'ERP""." -ForegroundColor Yellow
  Write-Host 'Lancez d''abord envoyer-sur-github.bat jusqu''au bout, puis relancez ce script.'
  Remove-Item -Recurse -Force $Erp
  Pause-Fin 1
}

# Identite Git (comme pour "Gestion de Stock").
$nom = git -C "$Erp" config user.name
if (-not $nom) {
  $gs = Join-Path $Bureau 'Gestion de Stock'
  $n = git -C "$gs" config user.name;  if ($n) { git -C "$Erp" config user.name  "$n" }
  $m = git -C "$gs" config user.email; if ($m) { git -C "$Erp" config user.email "$m" }
}

Write-Host ''
Write-Host '2/3  Rangement des dossiers des applications (copie dans <Application>\Docs) ...' -ForegroundColor Cyan
$inventaire = @()
foreach ($source in $Applications.Keys) {
  $de = Join-Path $Bureau $source
  $vers = Join-Path (Join-Path $Erp $Applications[$source]) 'Docs'
  if (-not (Test-Path $de)) { Write-Host "  - $source : absent du Bureau, ignore"; continue }
  New-Item -ItemType Directory -Force -Path $vers | Out-Null
  robocopy "$de" "$vers" /E /NFL /NDL /NJH /NJS /NP /XD node_modules .git dist | Out-Null
  if ($LASTEXITCODE -ge 8) { Write-Host "  - $source : la copie a echoue" -ForegroundColor Red; continue }
  $fichiers = Get-ChildItem -Recurse -File $vers
  $taille = ($fichiers | Measure-Object Length -Sum).Sum
  Write-Host ("  - {0} -> {1}\Docs : {2} fichier(s), {3:N1} Mo" -f $source, $Applications[$source], $fichiers.Count, ($taille / 1MB))
  $inventaire += "== $($Applications[$source])\Docs  (depuis Bureau\$source)"
  $inventaire += ($fichiers | ForEach-Object { "{0,10:N0} Ko  {1}" -f ($_.Length / 1KB), $_.FullName.Substring($Erp.Length + 1) })
  $inventaire += ''
}
$inventaire | Set-Content -Encoding UTF8 (Join-Path $Erp 'inventaire-docs.txt')

Write-Host ''
Write-Host '3/3  Termine.' -ForegroundColor Green
Write-Host "Dossier cree : $Erp"
Write-Host 'Liste des fichiers ranges : inventaire-docs.txt (dans ce dossier).'
Write-Host ''
Write-Host 'Rien n''a ete envoye sur GitHub. Les dossiers du Bureau sont toujours a leur place.'
Write-Host 'Etape suivante : dans l''application Claude, menu "+" > "Add folder" > choisir "ERP de HBC".'
Pause-Fin 0

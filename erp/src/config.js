// Réglages du portail ERP HBC.

// Adresse de GestiStock (tuile « GestiStock »).
// - Développement : http://<même adresse que l'ERP>:3000 (même nom d'hôte = même cookie de connexion).
// - Après l'intégration : /stock/ (fichier .env.production).
function adresseGestiStock() {
  const reglee = (import.meta.env.VITE_ADRESSE_GESTISTOCK || '').trim()
  if (reglee) return reglee
  if (import.meta.env.DEV) return `${window.location.protocol}//${window.location.hostname}:3000`
  return '/stock/'
}

export const ADRESSE_GESTISTOCK = adresseGestiStock()

// Vérification de la session pendant que le portail est ouvert (comme GestiStock).
export const VERIFICATION_SESSION_MS = 30_000

// Durée de l'écran de chargement (design « PAGE DE CHARGEMENT (3 secondes) »).
export const DUREE_CHARGEMENT_MS = 3_000

const image = (nom) => new URL(`./assets/apps/${nom}.png`, import.meta.url).href

// Applications, dans l'ordre des designs (page 1 puis page 2).
// adresse = null : tuile « Bientôt disponible ».
// pourTous = true : visible par tout compte actif. Sinon, liste des rôles autorisés (à définir app par app).
export const APPLICATIONS = [
  { code: 'gded', nom: 'GDED', image: image('gded'), adresse: null, pourTous: true },
  { code: 'gestirh', nom: 'GestiRH', image: image('gestirh'), adresse: null, pourTous: true },
  {
    code: 'gestistock',
    nom: 'GestiStock',
    image: image('gestistock'),
    adresse: ADRESSE_GESTISTOCK,
    pourTous: true,
    description: 'Gestion de stock : demandes, réquisitions, entrées et sorties.',
  },
  { code: 'gps-tracking', nom: 'GPS Tracking', image: image('gps-tracking'), adresse: null, pourTous: true },
  { code: 'reporting-terrain', nom: 'Reporting Terrain', image: image('reporting-terrain'), adresse: null, pourTous: true },
  { code: 'daily-reporting', nom: 'Daily Reporting\n(Maintenance)', image: image('daily-reporting'), adresse: null, pourTous: true },
  { code: 'gestion-incidents', nom: 'Gestion Incidents', image: image('gestion-incidents'), adresse: null, pourTous: true },
  { code: 'parc-auto-moto', nom: 'Parc Auto/Moto', image: image('parc-auto-moto'), adresse: null, pourTous: true },
  { code: 'donnees-hbc', nom: 'Données HBC', image: image('donnees-hbc'), adresse: null, pourTous: true },
  { code: 'site-web-hbc', nom: 'Site web HBC', image: image('site-web-hbc'), adresse: null, pourTous: true },
  { code: 'employes-terrain', nom: 'Employés Terrain', image: image('employes-terrain'), adresse: null, pourTous: true },
  { code: 'comite-hbc', nom: 'Comité HBC', image: image('comite-hbc'), adresse: null, pourTous: true },
  { code: 'gestion-projets', nom: 'Gestion de Projets', image: image('gestion-projets'), adresse: null, pourTous: true },
  { code: 'agenda-hbc', nom: 'Agenda HBC', image: image('agenda-hbc'), adresse: null, pourTous: true },
  { code: 'jobs-descriptions', nom: 'Jobs descriptions', image: image('jobs-descriptions'), adresse: null, pourTous: true },
]

// Les 9 tuiles vides « App » de la page 2 du design : cachées pour l'instant (mettre true pour les afficher).
export const AFFICHER_TUILES_VIDES = false
export const TUILES_PAR_PAGE = 9 // 3 par ligne × 3 lignes

export function applicationsVisibles(session) {
  return APPLICATIONS.filter(
    (a) => a.pourTous || session?.administrateur || (a.roles || []).some((r) => session?.roles?.includes(r)),
  )
}

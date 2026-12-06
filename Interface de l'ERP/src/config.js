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

// Adresse du GDED (tuile « GDED ») : même principe que GestiStock.
// - Développement : http://<même adresse que l'ERP>:3002 (lancer Bureau › GDED › demarrer-gded.bat).
// - Après l'intégration : /gded/.
function adresseGded() {
  const reglee = (import.meta.env.VITE_ADRESSE_GDED || '').trim()
  if (reglee) return reglee
  if (import.meta.env.DEV) return `${window.location.protocol}//${window.location.hostname}:3002`
  return '/gded/'
}

export const ADRESSE_GDED = adresseGded()

// Vérification de la session pendant que le portail est ouvert (comme GestiStock).
export const VERIFICATION_SESSION_MS = 30_000

// Durée de l'écran de chargement (design « PAGE DE CHARGEMENT (3 secondes) »).
export const DUREE_CHARGEMENT_MS = 1_500

// Écran de chargement affiché au clic sur une application, avant de l'ouvrir.
export const DUREE_OUVERTURE_APP_MS = 1_000

const image = (nom) => new URL(`./assets/apps/${nom}.png`, import.meta.url).href

// Applications. adresse = null : tuile « Bientôt disponible ».
// pourTous = true : visible par tout compte actif. Sinon, liste des rôles autorisés (à définir app par app).
// ouverture (décision du 06/12) :
//   'portail' = s'ouvre dans le même onglet, dans le portail, avec le bouton « ‹ Page d'accueil » en bas à droite ;
//   'onglet'  = s'ouvre dans un nouvel onglet du navigateur (hébergement ou site extérieur à l'ERP).
const A = {
  gestistock: {
    code: 'gestistock',
    nom: 'GestiStock',
    image: image('gestistock'),
    adresse: ADRESSE_GESTISTOCK,
    ouverture: 'portail',
    pourTous: true,
    description: 'Gestion de stock : demandes, réquisitions, entrées et sorties.',
  },
  reportingTerrain: { code: 'reporting-terrain', nom: 'Reporting Terrain', image: image('reporting-terrain'), adresse: null, ouverture: 'portail', pourTous: true },
  // GPS Tracking : hébergé ailleurs que l'ERP.
  gpsTracking: { code: 'gps-tracking', nom: 'GPS Tracking', image: image('gps-tracking'), adresse: null, ouverture: 'onglet', pourTous: true },
  gestionIncidents: { code: 'gestion-incidents', nom: 'Gestion Incidents', image: image('gestion-incidents'), adresse: null, ouverture: 'portail', pourTous: true },
  dailyReporting: { code: 'daily-reporting', nom: 'Daily Reporting\n(Maintenance)', image: image('daily-reporting'), adresse: null, ouverture: 'portail', pourTous: true },
  parcAutoMoto: { code: 'parc-auto-moto', nom: 'Parc Auto/Moto', image: image('parc-auto-moto'), adresse: null, ouverture: 'portail', pourTous: true },
  gestirh: { code: 'gestirh', nom: 'GestiRH', image: image('gestirh'), adresse: null, ouverture: 'portail', pourTous: true },
  employesTerrain: { code: 'employes-terrain', nom: 'Employés Terrain', image: image('employes-terrain'), adresse: null, ouverture: 'portail', pourTous: true },
  comiteHbc: { code: 'comite-hbc', nom: 'Comité HBC', image: image('comite-hbc'), adresse: null, ouverture: 'portail', pourTous: true },
  // Jobs descriptions : lien Google Sheets à fournir (lien « publié sur le web » ou /preview, sinon Google refuse l'affichage dans le portail).
  jobsDescriptions: { code: 'jobs-descriptions', nom: 'Jobs descriptions', image: image('jobs-descriptions'), adresse: null, ouverture: 'portail', pourTous: true },
  // Données HBC : site de navigation du NAS (Nextcloud ?) à fournir.
  donneesHbc: { code: 'donnees-hbc', nom: 'Données HBC', image: image('donnees-hbc'), adresse: null, ouverture: 'onglet', pourTous: true },
  siteWebHbc: { code: 'site-web-hbc', nom: 'Site Web HBC', image: image('site-web-hbc'), adresse: null, ouverture: 'onglet', pourTous: true },
  agendaHbc: { code: 'agenda-hbc', nom: 'Agenda HBC', image: image('agenda-hbc'), adresse: null, ouverture: 'portail', pourTous: true },
  gestionProjets: { code: 'gestion-projets', nom: 'Gestion de Projets', image: image('gestion-projets'), adresse: null, ouverture: 'portail', pourTous: true },
  gesticompta: { code: 'gesticompta', nom: 'GestiCompta', image: image('gesticompta'), adresse: null, ouverture: 'portail', pourTous: true },
  // GDED : absent des designs du 06/12 ; placé dans « Outils Finance » à côté de GestiCompta (06/12, 23 h 40).
  gded: {
    code: 'gded',
    nom: 'GDED',
    image: image('gded'),
    adresse: ADRESSE_GDED,
    ouverture: 'portail',
    pourTous: true,
    description: 'Demandes d’engagement de dépenses : saisie, validations, budgets, paiements.',
  },
}

// Pages du portail, dans l'ordre des designs du 06/12 : une page = une ou deux catégories (cadres titrés),
// 3 tuiles par ligne dans chaque cadre. Les flèches ‹ › passent d'une page à l'autre.
export const PAGES = [
  [{ titre: 'Outils Techniques', applications: [A.gestistock, A.reportingTerrain, A.gpsTracking, A.gestionIncidents, A.dailyReporting, A.parcAutoMoto] }],
  [{ titre: 'Outils RH', applications: [A.gestirh, A.employesTerrain, A.comiteHbc, A.jobsDescriptions] }],
  [
    { titre: 'Informations HBC', applications: [A.donneesHbc, A.siteWebHbc, A.agendaHbc] },
    { titre: 'Projets HBC', applications: [A.gestionProjets] },
  ],
  [{ titre: 'Outils Finance', applications: [A.gesticompta, A.gded] }],
]

export const APPLICATIONS = Object.values(A)

function autorisee(app, session) {
  return app.pourTous || session?.administrateur || (app.roles || []).some((r) => session?.roles?.includes(r))
}

// Pages visibles par ce compte : les catégories sans application autorisée et les pages vides disparaissent.
export function pagesVisibles(session) {
  return PAGES.map((page) =>
    page
      .map((cat) => ({ ...cat, applications: cat.applications.filter((a) => autorisee(a, session)) }))
      .filter((cat) => cat.applications.length > 0),
  ).filter((page) => page.length > 0)
}

// Appels à l'API de GestiStock (Django). Adresses relatives seulement : /api/...
// Connexion par la session Django (cookie) ; aucun mot de passe ni jeton gardé dans le navigateur.

export const MESSAGES = {
  identifiants: 'Identifiant ou mot de passe incorrect.',
  blocage: 'Trop d’essais ratés. Attendez 5 minutes avant de réessayer.',
  autreAppareil:
    'Votre compte vient d’être ouvert sur un autre appareil : vous avez été déconnecté ici. Un compte ne peut être connecté que sur un seul appareil à la fois.',
  sessionTerminee: 'Votre session est terminée. Reconnectez-vous.',
  deconnecte: 'Vous êtes déconnecté. À bientôt !',
  serveur:
    'Le serveur GestiStock ne répond pas. Vérifiez qu’il est bien lancé, puis réessayez. Si le problème continue, appelez le service Informatique.',
  csrf:
    'Le serveur a refusé la connexion depuis cette adresse (protection CSRF). Prévenez le service Informatique.',
}

export class ErreurApi extends Error {
  constructor(message, { statut = 0, donnees = null, genre = 'erreur' } = {}) {
    super(message)
    this.statut = statut
    this.donnees = donnees
    this.genre = genre // 'erreur' | 'identifiants' | 'blocage' | 'serveur' | 'csrf' | 'non-connecte' | 'autre-appareil'
  }
}

function lireCookie(nom) {
  const ligne = document.cookie.split('; ').find((c) => c.startsWith(nom + '='))
  return ligne ? decodeURIComponent(ligne.slice(nom.length + 1)) : ''
}

// Cherche un message lisible dans la réponse de Django / DRF.
function messageDe(donnees) {
  if (!donnees) return ''
  if (typeof donnees === 'string') return ''
  for (const cle of ['erreur', 'message', 'detail', 'non_field_errors']) {
    const v = donnees[cle]
    if (typeof v === 'string' && v.trim()) return v.trim()
    if (Array.isArray(v) && typeof v[0] === 'string') return v[0]
  }
  return ''
}

function texteDe(donnees) {
  if (!donnees) return ''
  return (typeof donnees === 'string' ? donnees : JSON.stringify(donnees)).toLowerCase()
}

async function appeler(methode, adresse, corps) {
  const options = {
    method: methode,
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  }
  if (methode !== 'GET') {
    options.headers['Content-Type'] = 'application/json'
    options.headers['X-CSRFToken'] = lireCookie('csrftoken')
    options.body = JSON.stringify(corps ?? {})
  }

  let reponse
  try {
    reponse = await fetch(adresse, options)
  } catch {
    throw new ErreurApi(MESSAGES.serveur, { genre: 'serveur' })
  }

  const type = reponse.headers.get('content-type') || ''
  let donnees = null
  try {
    donnees = type.includes('application/json') ? await reponse.json() : await reponse.text()
  } catch {
    donnees = null
  }

  if (reponse.ok) return donnees

  const statut = reponse.status
  const texte = texteDe(donnees)
  const message = messageDe(donnees)

  // Proxy Vite sans Django (500/502/503/504 sans JSON) : serveur arrêté.
  if (statut >= 500 || (!type.includes('application/json') && statut === 404)) {
    throw new ErreurApi(MESSAGES.serveur, { statut, donnees, genre: 'serveur' })
  }
  if (statut === 403 && texte.includes('csrf')) {
    throw new ErreurApi(MESSAGES.csrf, { statut, donnees, genre: 'csrf' })
  }
  if (statut === 401 || (statut === 403 && /authentifi|connect/.test(texte) && !adresse.includes('/connexion/'))) {
    const autre = /autre[ _-]?appareil|autre_appareil/.test(texte)
    throw new ErreurApi(autre ? MESSAGES.autreAppareil : message || MESSAGES.sessionTerminee, {
      statut,
      donnees,
      genre: autre ? 'autre-appareil' : 'non-connecte',
    })
  }
  if (statut === 429 || /bloqu|trop d.essais|minutes/.test(texte)) {
    throw new ErreurApi(message || MESSAGES.blocage, { statut, donnees, genre: 'blocage' })
  }
  throw new ErreurApi(message || 'Une erreur est survenue. Réessayez.', { statut, donnees, genre: 'erreur' })
}

// Ramène la réponse de /api/session/ à une forme simple.
// Réponse réelle de GestiStock (vérifiée le 03/12/2026) :
//   { connecte, identifiant, nom (nom complet), departement, roles: ["Saisisseur", "Responsable Technique"],
//     agent_logistique, responsable, administrateur, emails }
// D'autres noms de champs restent acceptés au cas où le format évoluerait.
export function lireSession(donnees) {
  if (!donnees || typeof donnees !== 'object') return null
  const c = donnees.compte || donnees.utilisateur || donnees.user || donnees
  const connecte =
    donnees.connecte ?? donnees.authentifie ?? donnees.is_authenticated ?? Boolean(c && (c.identifiant || c.username || c.id))
  if (!connecte || !c) return null

  const identifiant = c.identifiant || c.username || ''
  const nomComplet =
    c.nom_complet ||
    c.nomComplet ||
    [c.prenom || c.first_name, c.nom || c.last_name].filter(Boolean).join(' ').trim() ||
    identifiant

  const departement =
    (typeof c.departement === 'object' && c.departement ? c.departement.nom : c.departement) || c.service || ''

  const administrateur = Boolean(
    c.administrateur ?? c.est_administrateur ?? c.is_superuser ?? c.superutilisateur ?? false,
  )

  let roles = c.roles || c.groupes || c.groups || []
  if (!Array.isArray(roles)) roles = Object.keys(roles).filter((k) => roles[k])
  roles = roles.map((r) => (typeof r === 'string' ? r : r?.libelle || r?.nom || r?.name || '')).filter(Boolean)
  if (administrateur && !roles.some((r) => /administrat/i.test(r))) roles = ['Administrateur', ...roles]

  return { identifiant, nomComplet, departement, roles, administrateur, brut: donnees }
}

export async function chargerSession() {
  try {
    const donnees = await appeler('GET', '/api/session/')
    return lireSession(donnees)
  } catch (e) {
    if (e.genre === 'non-connecte') return null
    throw e
  }
}

export function seConnecter(identifiant, motDePasse) {
  return appeler('POST', '/api/connexion/', { identifiant, mot_de_passe: motDePasse }).catch((e) => {
    // Mauvais identifiants : Django répond 400, 401 ou 403. Le message du serveur est gardé s'il existe.
    if (['non-connecte', 'erreur'].includes(e.genre) && [400, 401, 403].includes(e.statut)) {
      const msg = messageDe(e.donnees)
      throw new ErreurApi(msg || MESSAGES.identifiants, { statut: e.statut, donnees: e.donnees, genre: 'identifiants' })
    }
    throw e
  })
}

export function seDeconnecter() {
  return appeler('POST', '/api/deconnexion/', {})
}

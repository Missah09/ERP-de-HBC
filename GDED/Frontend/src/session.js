// Qui est connecté ?
// - Mode démonstration : compte choisi dans « Voir en tant que » (gardé pour cet onglet seulement,
//   pour pouvoir ouvrir le Saisisseur dans un onglet et le Valideur dans un autre).
// - Plus tard : la session Django de l'ERP (/api/session/), la même que l'accueil de l'ERP et GestiStock.

import { PROFILS_DEMO, ROLES, codeDepartement } from './donnees/references.js'

const CLE = 'gded-profil'

// Pour l'instant (décision du 06/12/2026) : pas de choix du compte, tout est visible
// avec le compte « Administrateur » (tous les rôles). Les rôles seront remis plus tard.
export function profilDemo() {
  return PROFILS_DEMO.find((p) => p.identifiant === 'admin')
}

export function choisirProfilDemo(identifiant) {
  try {
    window.sessionStorage.setItem(CLE, identifiant)
  } catch {
    // onglet sans stockage : le choix est perdu au rechargement
  }
}

// Session réelle (utilisée quand MODE_DEMO = false).
// Réponse de /api/session/ (vérifiée le 03/12/2026) :
//   { connecte, identifiant, nom, departement, roles: ["Saisisseur", …], administrateur, … }
// Les rôles GDED (« Valideur N1 », « Comptable », « Valideur N2 », « Trésorier ») seront ajoutés côté serveur.
export async function chargerSession() {
  let reponse
  try {
    reponse = await fetch('/api/session/', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
  } catch {
    throw new Error('Le serveur de l’ERP ne répond pas. Réessayez dans un instant ou appelez le service Informatique.')
  }
  if (reponse.status === 401 || reponse.status === 403) return null
  if (!reponse.ok) throw new Error('Le serveur de l’ERP ne répond pas correctement. Appelez le service Informatique.')
  const s = await reponse.json()
  if (!s?.connecte) return null
  const roles = (s.roles || []).filter((r) => Object.values(ROLES).includes(r))
  if (s.administrateur && !roles.includes(ROLES.ADMIN)) roles.unshift(ROLES.ADMIN)
  return {
    identifiant: s.identifiant,
    nomComplet: s.nom || s.identifiant,
    departement: codeDepartement(s.departement),
    roles: roles.length ? roles : [ROLES.SAISISSEUR],
  }
}

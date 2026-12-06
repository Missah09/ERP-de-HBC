// Réglages du GDED.

// MODE_DEMO = true : le serveur GDED n'existe pas encore. On choisit un compte de démonstration
// (« Voir en tant que ») et les données restent dans le navigateur.
// Quand le module `gded` du Django de l'ERP sera prêt : passer à false. Le GDED utilisera alors la connexion
// de l'accueil de l'ERP (/api/session/) et ses rôles, et le sélecteur disparaîtra.
export const MODE_DEMO = true

// Accueil de l'ERP (là où l'on se connecte).
export const ADRESSE_ERP = '/'

// Mise à jour automatique des écrans (en millisecondes), comme GestiStock.
export const RAFRAICHISSEMENT_MS = 30000

// Listes de référence du GDED.
// Départements : les mêmes que les comptes de l'ERP (GestiStock). Le sigle sert au n° de la DED (26_LOG_0005).

export const DEPARTEMENTS = [
  { code: 'LOG', nom: 'Logistique' },
  { code: 'TEC', nom: 'Technique' },
  { code: 'FIN', nom: 'Finance' },
  { code: 'DIR', nom: 'Direction' },
  { code: 'INF', nom: 'Informatique' },
]

export const nomDepartement = (code) => DEPARTEMENTS.find((d) => d.code === code)?.nom || code || '—'
export const codeDepartement = (nom) =>
  DEPARTEMENTS.find((d) => d.nom.toLowerCase() === String(nom || '').toLowerCase())?.code || ''

export const CATEGORIES = ['Achat', 'Carburant', 'Ration', 'Matériel', 'Crédit téléphonique', 'Maintenance', 'Entretien']

export const MODES = [
  { code: 'CASH', nom: 'Cash' },
  { code: 'VIREMENT', nom: 'Virement' },
  { code: 'MOBILE', nom: 'Mobile Money' },
  { code: 'CHEQUE', nom: 'Chèque' },
]
export const nomMode = (code) => MODES.find((m) => m.code === code)?.nom || code

export const BANQUES = ['BOA', 'BFV-SG', 'BNI', 'BMOI', 'Accès Banque', 'SBM', 'Baobab', 'Autre']
export const OPERATEURS = ['MVola', 'Orange Money', 'Airtel Money']

// Étapes du circuit (statut d'une DED).
export const STATUTS = {
  BROUILLON: 'BROUILLON',
  ATTENTE_N1: 'ATTENTE_N1',
  ATTENTE_COMPTABLE: 'ATTENTE_COMPTABLE',
  ATTENTE_N2: 'ATTENTE_N2',
  A_PAYER: 'A_PAYER',
  PAYEE: 'PAYEE',
  REFUSEE_N1: 'REFUSEE_N1',
  REFUSEE_N2: 'REFUSEE_N2',
}

// Rôles du GDED. Un compte peut en avoir plusieurs.
export const ROLES = {
  SAISISSEUR: 'Saisisseur',
  N1: 'Valideur N1',
  COMPTABLE: 'Comptable',
  N2: 'Valideur N2',
  TRESORIER: 'Trésorier',
  ADMIN: 'Administrateur',
}

// Seuils du contrôle budgétaire.
export const SEUIL_ALERTE = 80 // % : avertissement
export const SEUIL_BLOCAGE = 100 // % : au-delà, la validation N2 est bloquée

// Comptes de démonstration (le temps que le serveur GDED existe).
// Noms tirés de « GDED HBC.txt » ; Comptable, Valideur N2 et Trésorier ne sont pas encore désignés.
export const PROFILS_DEMO = [
  { identifiant: 'hasina', nomComplet: 'Mme Hasina', departement: 'LOG', roles: [ROLES.SAISISSEUR] },
  { identifiant: 'tovo', nomComplet: 'Mr Tovo', departement: 'TEC', roles: [ROLES.SAISISSEUR] },
  { identifiant: 'raissa', nomComplet: 'Mme Raissa', departement: 'DIR', roles: [ROLES.SAISISSEUR] },
  { identifiant: 'haja', nomComplet: 'Mr Haja', departement: 'LOG', roles: [ROLES.N1] },
  { identifiant: 'daniel', nomComplet: 'Mr Daniel', departement: 'TEC', roles: [ROLES.N1] },
  { identifiant: 'samy', nomComplet: 'Mr Samy', departement: 'DIR', roles: [ROLES.N1] },
  { identifiant: 'comptable', nomComplet: 'Comptable (démo)', departement: 'FIN', roles: [ROLES.COMPTABLE] },
  { identifiant: 'valideur2', nomComplet: 'Valideur N2 (démo)', departement: 'DIR', roles: [ROLES.N2] },
  { identifiant: 'tresorier', nomComplet: 'Trésorier (démo)', departement: 'FIN', roles: [ROLES.TRESORIER] },
  {
    identifiant: 'admin',
    nomComplet: 'Administrateur',
    departement: 'INF',
    roles: [ROLES.ADMIN, ROLES.SAISISSEUR, ROLES.N1, ROLES.COMPTABLE, ROLES.N2, ROLES.TRESORIER],
  },
]

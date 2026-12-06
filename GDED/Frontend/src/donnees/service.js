// Données du GDED — VERSION DE DÉMONSTRATION.
// Tant que le serveur GDED (module `gded` du Django de l'ERP) n'existe pas, les DED et les budgets sont gardés
// dans le navigateur (localStorage). Chaque fonction ci-dessous deviendra un appel à l'API (/api/gded/...),
// et les règles « qui voit quoi » seront appliquées par le serveur.
// Les autres onglets ouverts sont prévenus tout de suite (événement « storage ») : le suivi se met à jour seul.

import { STATUTS as S, ROLES, SEUIL_BLOCAGE, nomDepartement, nomMode } from './references.js'
import { creerDonneesDemo } from './demo.js'
import { chiffres, telephone, ariary, cleePeriode, trimestreDe, lireMontant, lireQuantite } from '../format.js'

const CLE = 'gded-demo-v1'
let etat = null
const abonnes = new Set()

export class ErreurValidation extends Error {
  constructor(message, champs = {}) {
    super(message)
    this.champs = champs
  }
}

// ---------- Lecture / écriture ----------

function lireStockage() {
  try {
    const t = window.localStorage.getItem(CLE)
    return t ? JSON.parse(t) : null
  } catch {
    return null
  }
}

function ecrire() {
  try {
    window.localStorage.setItem(CLE, JSON.stringify(etat))
  } catch {
    // stockage indisponible (navigation privée…) : les données restent en mémoire pour cette page
  }
}

function charger() {
  if (etat) return etat
  etat = lireStockage()
  if (!etat || etat.version !== 1) {
    etat = creerDonneesDemo()
    ecrire()
  }
  return etat
}

function prevenir() {
  for (const f of abonnes) f()
}

function enregistrer() {
  etat.modifie_le = new Date().toISOString()
  ecrire()
  prevenir()
}

export function abonner(f) {
  abonnes.add(f)
  return () => abonnes.delete(f)
}

// Changement fait dans un autre onglet : on relit tout de suite.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === CLE) {
      etat = null
      charger()
      prevenir()
    }
  })
}

// Relecture périodique (avec le serveur, ce sera l'appel à l'API toutes les 30 s).
export function rafraichir() {
  const lu = lireStockage()
  if (lu && lu.modifie_le !== etat?.modifie_le) {
    etat = lu
    prevenir()
  }
}

export function donnees() {
  return charger()
}

export function reinitialiserDemo() {
  etat = creerDonneesDemo()
  enregistrer()
}

// ---------- Calculs ----------

export const montantDed = (d) => d.lignes.reduce((t, l) => t + (Number(l.qte) || 0) * (Number(l.pu) || 0), 0)

export const aLeRole = (moi, role) => Boolean(moi?.roles?.includes(role) || moi?.roles?.includes(ROLES.ADMIN))

const ENGAGEES = [S.A_PAYER, S.PAYEE]

export function budgetPar(id) {
  return charger().budgets.find((b) => b.id === id) || null
}

// Montant engagé sur un budget = DED validées par le Valideur N2 (à payer ou payées).
export function engageSur(budgetId, sauf = null) {
  return charger()
    .deds.filter((d) => d.budget_id === budgetId && ENGAGEES.includes(d.statut) && d.id !== sauf)
    .reduce((t, d) => t + montantDed(d), 0)
}

export function payeSur(budgetId) {
  return charger()
    .deds.filter((d) => d.budget_id === budgetId && d.statut === S.PAYEE)
    .reduce((t, d) => t + montantDed(d), 0)
}

export function nbDedSur(budgetId) {
  return charger().deds.filter((d) => d.budget_id === budgetId).length
}

export function tauxBudget(budget, ajout = 0) {
  if (!budget || !budget.montant) return 0
  return ((engageSur(budget.id) + ajout) / budget.montant) * 100
}

// ---------- Qui voit quoi (sera fait par le serveur) ----------

export function dedPar(id) {
  return charger().deds.find((d) => d.id === id) || null
}

const estAdmin = (moi) => moi?.roles?.includes(ROLES.ADMIN)

// Administrateur : toutes les DED ; sinon celles que la personne a saisies.
export function mesDemandes(moi) {
  return charger()
    .deds.filter((d) => estAdmin(moi) || d.saisisseur?.identifiant === moi.identifiant)
    .sort((a, b) => (b.envoye_le || b.modifie_le).localeCompare(a.envoye_le || a.modifie_le))
}

export function fileN1(moi) {
  return charger()
    .deds.filter((d) => d.statut === S.ATTENTE_N1 && (estAdmin(moi) || d.departement === moi.departement))
    .sort((a, b) => a.envoye_le.localeCompare(b.envoye_le))
}

export function traiteesN1(moi) {
  return charger()
    .deds.filter((d) => {
      if (!(estAdmin(moi) || d.departement === moi.departement)) return false
      return d.historique.some((h) => h.type === 'VALIDATION_N1' || h.type === 'REFUS_N1')
    })
    .sort((a, b) => dateEtape(b, ['VALIDATION_N1', 'REFUS_N1']).localeCompare(dateEtape(a, ['VALIDATION_N1', 'REFUS_N1'])))
}

export function fileComptable() {
  return charger()
    .deds.filter((d) => d.statut === S.ATTENTE_COMPTABLE)
    .sort((a, b) => a.envoye_le.localeCompare(b.envoye_le))
}

export function traiteesComptable() {
  return charger()
    .deds.filter((d) => d.historique.some((h) => h.type === 'IMPUTATION'))
    .sort((a, b) => dateEtape(b, ['IMPUTATION']).localeCompare(dateEtape(a, ['IMPUTATION'])))
}

export function fileN2() {
  return charger()
    .deds.filter((d) => d.statut === S.ATTENTE_N2)
    .sort((a, b) => a.envoye_le.localeCompare(b.envoye_le))
}

export function traiteesN2() {
  return charger()
    .deds.filter((d) => d.historique.some((h) => h.type === 'VALIDATION_N2' || h.type === 'REFUS_N2'))
    .sort((a, b) => dateEtape(b, ['VALIDATION_N2', 'REFUS_N2']).localeCompare(dateEtape(a, ['VALIDATION_N2', 'REFUS_N2'])))
}

export function aPayer() {
  return charger()
    .deds.filter((d) => d.statut === S.A_PAYER)
    .sort((a, b) => a.envoye_le.localeCompare(b.envoye_le))
}

export function payees() {
  return charger()
    .deds.filter((d) => d.statut === S.PAYEE)
    .sort((a, b) => (b.paiement_effectue?.date || '').localeCompare(a.paiement_effectue?.date || ''))
}

export function budgets() {
  return charger().budgets
}

export function voitBudgets(moi) {
  return aLeRole(moi, ROLES.COMPTABLE) || aLeRole(moi, ROLES.N2) || moi?.departement === 'DIR'
}

// Tableau de bord : les saisisseurs et les Valideurs N1 ne voient que leur département.
export function perimetreTableau(moi) {
  if (estAdmin(moi)) return null
  const global = [ROLES.COMPTABLE, ROLES.N2, ROLES.TRESORIER].some((r) => moi.roles.includes(r)) || moi.departement === 'DIR'
  return global ? null : moi.departement
}

export function compteurs(moi) {
  const r = {}
  if (aLeRole(moi, ROLES.N1)) r.n1 = fileN1(moi).length
  if (aLeRole(moi, ROLES.COMPTABLE)) r.comptable = fileComptable().length
  if (aLeRole(moi, ROLES.N2)) r.n2 = fileN2().length
  if (aLeRole(moi, ROLES.TRESORIER)) r.tresorerie = aPayer().length
  if (voitBudgets(moi)) {
    const p = cleePeriode(trimestreDe())
    r.budgets = charger().budgets.filter((b) => !b.cloture && b.periode === p && tauxBudget(b) >= 80).length
  }
  return r
}

export function dateEtape(d, types) {
  const h = [...d.historique].reverse().find((x) => types.includes(x.type))
  return h ? h.quand : ''
}

export function etape(d, types) {
  return [...d.historique].reverse().find((x) => types.includes(x.type)) || null
}

export function beneficiaires() {
  return charger().beneficiaires
}

// ---------- Saisie ----------

function signature(moi) {
  return { identifiant: moi.identifiant, nom: moi.nomComplet }
}

function evenement(d, type, moi, commentaire = '') {
  d.historique.push({ type, quand: new Date().toISOString(), par: signature(moi), commentaire })
  d.modifie_le = new Date().toISOString()
}

// Nettoie et contrôle le formulaire. `strict` = envoi (tout obligatoire) ; sinon brouillon (peu de contrôles).
function lireFormulaire(f, moi, strict) {
  const champs = {}
  const departement = f.departement || moi.departement
  if (!departement) champs.departement = 'Choisissez le département.'

  const nom = String(f.beneficiaire_nom || '').trim()
  const tel = chiffres(f.beneficiaire_telephone)
  if (strict && !nom) champs.beneficiaire_nom = 'Indiquez le nom du bénéficiaire.'
  if (strict && !tel) champs.beneficiaire_telephone = 'Indiquez le numéro de téléphone du bénéficiaire.'
  else if (tel && !/^0\d{9}$/.test(tel)) champs.beneficiaire_telephone = 'Le numéro doit avoir 10 chiffres (ex. 034 12 345 67).'
  else if (tel && nom) {
    const connu = charger().beneficiaires.find((b) => b.telephone === tel)
    if (connu && connu.nom.toLowerCase() !== nom.toLowerCase())
      champs.beneficiaire_telephone = `Ce numéro est déjà enregistré pour « ${connu.nom} ». Un numéro ne peut pas changer de bénéficiaire.`
  }

  const mode = f.mode
  const p = { mode }
  if (strict && !mode) champs.mode = 'Choisissez le moyen de paiement.'
  if (mode === 'VIREMENT') {
    p.banque = f.banque || ''
    p.compte = String(f.compte || '').trim()
    if (strict && !p.banque) champs.banque = 'Choisissez la banque.'
    if (strict && !p.compte) champs.compte = 'Indiquez le numéro de compte.'
  } else if (mode === 'MOBILE') {
    p.operateur = f.operateur || ''
    p.numero = chiffres(f.numero)
    p.frais = f.frais || 'SANS'
    if (strict && !p.operateur) champs.operateur = 'Choisissez l’opérateur.'
    if (strict && !p.numero) champs.numero = 'Indiquez le numéro Mobile Money.'
    else if (p.numero && !/^0\d{9}$/.test(p.numero)) champs.numero = 'Le numéro doit avoir 10 chiffres.'
  } else if (mode === 'CHEQUE') {
    p.cheque = String(f.cheque || '').trim()
    p.banque = f.banque || ''
  }

  const lignes = []
  const erreursLignes = []
  ;(f.lignes || []).forEach((l, i) => {
    const libelle = String(l.libelle || '').trim()
    const qte = lireQuantite(l.qte)
    const pu = lireMontant(l.pu)
    const vide = !libelle && qte === null && pu === null
    if (vide) return
    const e = {}
    if (strict && !libelle) e.libelle = 'Libellé obligatoire.'
    if (strict && qte === null) e.qte = 'Quantité ?'
    else if (qte !== null && (Number.isNaN(qte) || qte <= 0)) e.qte = 'Quantité > 0.'
    if (strict && pu === null) e.pu = 'Prix ?'
    else if (pu !== null && (Number.isNaN(pu) || pu <= 0)) e.pu = 'Prix > 0.'
    if (Object.keys(e).length) erreursLignes[i] = e
    lignes.push({ libelle, qte: Number.isNaN(qte) ? null : qte, pu: Number.isNaN(pu) ? null : pu })
  })
  if (erreursLignes.length) champs.lignes = erreursLignes
  if (strict && lignes.length === 0) champs.lignes_vides = 'Ajoutez au moins une ligne à la demande.'

  return {
    champs,
    valeurs: { departement, beneficiaire: { nom, telephone: tel }, paiement: p, lignes },
  }
}

function nouvelleDed(moi) {
  const maintenant = new Date().toISOString()
  return {
    id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    reference: null,
    statut: S.BROUILLON,
    saisisseur: signature(moi),
    cree_le: maintenant,
    modifie_le: maintenant,
    envoye_le: null,
    historique: [],
  }
}

function dedModifiable(moi, id) {
  if (!id) return null
  const d = dedPar(id)
  if (!d) throw new ErreurValidation('Ce brouillon n’existe plus.')
  if (d.statut !== S.BROUILLON || (d.saisisseur.identifiant !== moi.identifiant && !estAdmin(moi)))
    throw new ErreurValidation('Cette DED a déjà été envoyée : elle ne peut plus être modifiée.')
  return d
}

// Contrôle avant d'envoyer (pour afficher les erreurs avant la question de confirmation).
export function verifierEnvoi(moi, formulaire) {
  charger()
  return lireFormulaire(formulaire, moi, true).champs
}

export function enregistrerBrouillon(moi, formulaire, id) {
  charger()
  const { champs, valeurs } = lireFormulaire(formulaire, moi, false)
  const erreurs = { ...champs }
  delete erreurs.lignes_vides
  if (Object.keys(erreurs).length) throw new ErreurValidation('Corrigez les champs en rouge.', erreurs)
  let d = dedModifiable(moi, id)
  if (!d) {
    d = nouvelleDed(moi)
    etat.deds.push(d)
  }
  Object.assign(d, valeurs, { modifie_le: new Date().toISOString() })
  enregistrer()
  return d
}

export function envoyerDed(moi, formulaire, id) {
  charger()
  const { champs, valeurs } = lireFormulaire(formulaire, moi, true)
  if (Object.keys(champs).length) throw new ErreurValidation('Corrigez les champs en rouge.', champs)
  let d = dedModifiable(moi, id)
  if (!d) {
    d = nouvelleDed(moi)
    etat.deds.push(d)
  }
  Object.assign(d, valeurs)
  const maintenant = new Date()
  const aa = String(maintenant.getFullYear()).slice(2)
  const cle = `${aa}_${d.departement}`
  etat.compteurs[cle] = (etat.compteurs[cle] || 0) + 1
  d.reference = `${aa}_${d.departement}_${String(etat.compteurs[cle]).padStart(4, '0')}`
  d.statut = S.ATTENTE_N1
  d.envoye_le = maintenant.toISOString()
  evenement(d, 'ENVOI', moi)
  if (d.beneficiaire.telephone && !etat.beneficiaires.some((b) => b.telephone === d.beneficiaire.telephone))
    etat.beneficiaires.push({ telephone: d.beneficiaire.telephone, nom: d.beneficiaire.nom })
  enregistrer()
  return d
}

export function supprimerBrouillon(moi, id) {
  charger()
  const d = dedModifiable(moi, id)
  etat.deds = etat.deds.filter((x) => x.id !== d.id)
  enregistrer()
}

// ---------- Décisions ----------

function aTraiter(id, statut, message) {
  charger()
  const d = dedPar(id)
  if (!d) throw new ErreurValidation('Cette DED n’existe plus.')
  if (d.statut !== statut) throw new ErreurValidation(message)
  return d
}

function motifObligatoire(motif) {
  const m = String(motif || '').trim()
  if (!m) throw new ErreurValidation('Indiquez le motif du refus : il sera montré au saisisseur.', { motif: 'Motif obligatoire.' })
  if (m.length > 300) throw new ErreurValidation('Motif trop long.', { motif: '300 caractères au plus.' })
  return m
}

export function validerN1(moi, id, commentaire) {
  const d = aTraiter(id, S.ATTENTE_N1, 'Cette DED a déjà été traitée par un autre valideur.')
  if (!estAdmin(moi) && d.departement !== moi.departement) throw new ErreurValidation('Cette DED n’est pas de votre département.')
  d.statut = S.ATTENTE_COMPTABLE
  evenement(d, 'VALIDATION_N1', moi, String(commentaire || '').trim())
  enregistrer()
  return d
}

export function refuserN1(moi, id, motif) {
  const m = motifObligatoire(motif)
  const d = aTraiter(id, S.ATTENTE_N1, 'Cette DED a déjà été traitée par un autre valideur.')
  d.statut = S.REFUSEE_N1
  evenement(d, 'REFUS_N1', moi, m)
  enregistrer()
  return d
}

export function imputer(moi, id, categorie, budgetId) {
  const champs = {}
  if (!categorie) champs.categorie = 'Choisissez la catégorie.'
  if (!budgetId) champs.budget = 'Choisissez le budget.'
  if (Object.keys(champs).length) throw new ErreurValidation('Choisissez la catégorie et le budget.', champs)
  const d = aTraiter(id, S.ATTENTE_COMPTABLE, 'Cette DED a déjà été imputée.')
  const b = budgetPar(budgetId)
  if (!b || b.cloture) throw new ErreurValidation('Ce budget n’est plus ouvert.', { budget: 'Budget clôturé.' })
  d.categorie = categorie
  d.budget_id = budgetId
  d.statut = S.ATTENTE_N2
  evenement(d, 'IMPUTATION', moi, `${categorie} · ${b.nom}`)
  enregistrer()
  return d
}

export function validerN2(moi, id, commentaire) {
  const d = aTraiter(id, S.ATTENTE_N2, 'Cette DED a déjà été traitée.')
  const b = budgetPar(d.budget_id)
  const apres = tauxBudget(b, montantDed(d))
  if (apres > SEUIL_BLOCAGE + 1e-9)
    throw new ErreurValidation(
      `Validation impossible : le budget « ${b.nom} » passerait à ${Math.round(apres)} %. Refusez la DED ou demandez au Comptable d’augmenter le budget.`,
    )
  d.statut = S.A_PAYER
  evenement(d, 'VALIDATION_N2', moi, String(commentaire || '').trim())
  enregistrer()
  return d
}

export function refuserN2(moi, id, motif) {
  const m = motifObligatoire(motif)
  const d = aTraiter(id, S.ATTENTE_N2, 'Cette DED a déjà été traitée.')
  d.statut = S.REFUSEE_N2
  evenement(d, 'REFUS_N2', moi, m)
  enregistrer()
  return d
}

// ---------- Trésorerie ----------

export function payer(moi, id, f) {
  const champs = {}
  const jour = String(f.date || '')
  const aujourdhui = new Date()
  const auj = `${aujourdhui.getFullYear()}-${String(aujourdhui.getMonth() + 1).padStart(2, '0')}-${String(aujourdhui.getDate()).padStart(2, '0')}`
  if (!jour) champs.date = 'Indiquez la date du paiement.'
  else if (jour > auj) champs.date = 'La date ne peut pas être dans le futur.'
  const mode = f.mode
  if (!mode) champs.mode = 'Choisissez le moyen de paiement.'
  const reference = String(f.reference || '').trim()
  if (mode && mode !== 'CASH' && !reference)
    champs.reference = {
      VIREMENT: 'Indiquez le n° du virement.',
      CHEQUE: 'Indiquez le n° du chèque.',
      MOBILE: 'Indiquez le n° de la transaction.',
    }[mode]
  if (mode === 'VIREMENT' && !String(f.compte || '').trim()) champs.compte = 'Indiquez le n° de compte.'
  if (mode === 'MOBILE' && !/^0\d{9}$/.test(chiffres(f.numero))) champs.numero = 'Numéro à 10 chiffres.'
  if (Object.keys(champs).length) throw new ErreurValidation('Corrigez les champs en rouge.', champs)

  const d = aTraiter(id, S.A_PAYER, 'Cette DED a déjà été payée.')
  d.paiement_effectue = {
    date: jour,
    mode,
    reference,
    banque: f.banque || '',
    compte: String(f.compte || '').trim(),
    operateur: f.operateur || '',
    numero: chiffres(f.numero),
    frais: f.frais || '',
    observation: String(f.observation || '').trim(),
    par: signature(moi),
    le: new Date().toISOString(),
  }
  d.statut = S.PAYEE
  const changement = mode !== d.paiement.mode ? ` (prévu en ${nomMode(d.paiement.mode)})` : ''
  evenement(d, 'PAIEMENT', moi, `${nomMode(mode)}${reference ? ' · réf. ' + reference : ''}${changement}`)
  enregistrer()
  return d
}

// ---------- Budgets (Comptable) ----------

function lireBudget(f, id) {
  const champs = {}
  const nom = String(f.nom || '').trim()
  if (!nom) champs.nom = 'Indiquez le nom du budget.'
  if (!f.departement) champs.departement = 'Choisissez le département.'
  if (!f.categorie) champs.categorie = 'Choisissez la catégorie.'
  if (!f.periode) champs.periode = 'Choisissez la période.'
  const montant = lireMontant(f.montant)
  if (montant === null) champs.montant = 'Indiquez le montant alloué.'
  else if (Number.isNaN(montant) || montant <= 0) champs.montant = 'Le montant doit être supérieur à 0.'
  else if (id) {
    const engage = engageSur(id)
    if (montant < engage) champs.montant = `Le budget a déjà ${ariary(engage)} engagés : le montant ne peut pas être plus petit.`
  }
  const doublon = charger().budgets.find(
    (b) =>
      b.id !== id &&
      b.nom.toLowerCase() === nom.toLowerCase() &&
      b.departement === f.departement &&
      b.periode === f.periode,
  )
  if (nom && doublon) champs.nom = 'Un budget de ce nom existe déjà pour ce département et cette période.'
  if (Object.keys(champs).length) throw new ErreurValidation('Corrigez les champs en rouge.', champs)
  return { nom, departement: f.departement, categorie: f.categorie, periode: f.periode, montant: Math.round(montant) }
}

export function creerBudget(moi, f) {
  charger()
  const v = lireBudget(f, null)
  const b = { id: 'b' + Date.now().toString(36), ...v, cloture: false, cree_par: signature(moi), cree_le: new Date().toISOString() }
  etat.budgets.push(b)
  enregistrer()
  return b
}

export function modifierBudget(moi, id, f) {
  charger()
  const b = budgetPar(id)
  if (!b) throw new ErreurValidation('Ce budget n’existe plus.')
  const v = lireBudget(f, id)
  if (nbDedSur(id) > 0 && (v.departement !== b.departement || v.categorie !== b.categorie))
    throw new ErreurValidation('Des DED sont déjà imputées sur ce budget : son département et sa catégorie ne peuvent plus changer.')
  Object.assign(b, v, { modifie_par: signature(moi), modifie_le: new Date().toISOString() })
  enregistrer()
  return b
}

export function supprimerBudget(moi, id) {
  charger()
  if (nbDedSur(id) > 0)
    throw new ErreurValidation('Des DED sont imputées sur ce budget : il ne peut pas être supprimé. Clôturez-le à la place.')
  etat.budgets = etat.budgets.filter((b) => b.id !== id)
  enregistrer()
}

export function cloturerBudget(moi, id, cloture) {
  charger()
  const b = budgetPar(id)
  if (!b) throw new ErreurValidation('Ce budget n’existe plus.')
  b.cloture = Boolean(cloture)
  enregistrer()
  return b
}

// Budgets proposés au Comptable pour une DED : même département, ouverts, période en cours d'abord.
export function budgetsPourDed(d, categorie) {
  const p = cleePeriode(trimestreDe())
  return charger()
    .budgets.filter((b) => !b.cloture && b.departement === d.departement && (!categorie || b.categorie === categorie))
    .sort((a, b) => (a.periode === p ? -1 : 0) - (b.periode === p ? -1 : 0) || a.nom.localeCompare(b.nom))
}

// ---------- Textes ----------

export function resumePaiement(p) {
  if (!p) return '—'
  switch (p.mode) {
    case 'VIREMENT':
      return `Virement — ${[p.banque, p.compte].filter(Boolean).join(' ')}`
    case 'MOBILE':
      return `Mobile Money — ${[p.operateur, telephone(p.numero)].filter(Boolean).join(' · ')} · ${p.frais === 'AVEC' ? 'avec frais' : 'sans frais'}`
    case 'CHEQUE':
      return `Chèque${p.cheque ? ' n° ' + p.cheque : ''}${p.banque ? ' — ' + p.banque : ''}`
    case 'CASH':
      return 'Cash'
    default:
      return '—'
  }
}

export function libelleDed(d) {
  const l = d.lignes[0]
  if (!l) return '—'
  return d.lignes.length > 1 ? `${l.libelle} + ${d.lignes.length - 1} autre${d.lignes.length > 2 ? 's' : ''}` : l.libelle
}

export { nomDepartement }

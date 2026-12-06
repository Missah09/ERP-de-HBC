// Données d'exemple pour essayer le GDED avant le serveur.
// Les dates sont calculées à partir d'aujourd'hui, pour que le tableau de bord et les budgets restent parlants.

import { STATUTS as S } from './references.js'
import { cleePeriode, trimestreDe } from '../format.js'

const JOUR = 24 * 3600 * 1000

const PERSONNES = {
  hasina: 'Mme Hasina',
  tovo: 'Mr Tovo',
  raissa: 'Mme Raissa',
  haja: 'Mr Haja',
  daniel: 'Mr Daniel',
  samy: 'Mr Samy',
  comptable: 'Comptable (démo)',
  valideur2: 'Valideur N2 (démo)',
  tresorier: 'Trésorier (démo)',
}
const qui = (id) => ({ identifiant: id, nom: PERSONNES[id] })
const SAISISSEUR = { LOG: 'hasina', TEC: 'tovo', DIR: 'raissa' }
const VALIDEUR_N1 = { LOG: 'haja', TEC: 'daniel', DIR: 'samy' }

const ORDRE = [S.ATTENTE_N1, S.ATTENTE_COMPTABLE, S.ATTENTE_N2, S.A_PAYER, S.PAYEE]

export function creerDonneesDemo() {
  const maintenant = Date.now()
  const periode = cleePeriode(trimestreDe())
  const aa = String(new Date().getFullYear()).slice(2)

  const budgets = [
    ['b1', 'Budget Réception', 'DIR', 'Ration', 800000],
    ['b2', 'Budget Achat Fournitures', 'LOG', 'Achat', 5200000],
    ['b3', 'Budget Ration', 'LOG', 'Ration', 2600000],
    ['b4', 'Budget Crédit téléphonique', 'DIR', 'Crédit téléphonique', 1200000],
    ['b5', 'Budget Carburant', 'TEC', 'Carburant', 5000000],
    ['b6', 'Budget Matériel Bureau', 'LOG', 'Matériel', 3000000],
    ['b7', 'Budget Maintenance / Entretien', 'TEC', 'Maintenance', 1500000],
  ].map(([id, nom, departement, categorie, montant]) => ({
    id,
    nom,
    departement,
    categorie,
    periode,
    montant,
    cloture: false,
    cree_par: qui('comptable'),
    cree_le: new Date(maintenant - 60 * JOUR).toISOString(),
  }))

  const compteurs = {}
  const beneficiaires = []
  const deds = []

  const specs = []
  const ded = (spec) => specs.push(spec)
  function creer({ dep, jours, benef, tel, paiement, lignes, statut, categorie, budget, refus, payeLe }) {
    const envoye = maintenant - jours * JOUR
    const t = (fraction) => new Date(envoye + fraction * JOUR).toISOString()
    const cle = `${aa}_${dep}`
    compteurs[cle] = (compteurs[cle] || 0) + 1
    const d = {
      id: `${dep.toLowerCase()}${compteurs[cle]}`,
      reference: `${aa}_${dep}_${String(compteurs[cle]).padStart(4, '0')}`,
      statut,
      departement: dep,
      saisisseur: qui(SAISISSEUR[dep]),
      beneficiaire: { nom: benef, telephone: tel },
      paiement,
      lignes: lignes.map(([libelle, qte, pu]) => ({ libelle, qte, pu })),
      cree_le: t(-0.05),
      modifie_le: t(0),
      envoye_le: t(0),
      historique: [{ type: 'ENVOI', quand: t(0), par: qui(SAISISSEUR[dep]), commentaire: '' }],
    }
    if (!beneficiaires.some((b) => b.telephone === tel)) beneficiaires.push({ telephone: tel, nom: benef })

    const rang = ORDRE.indexOf(statut)
    if (statut === S.REFUSEE_N1) {
      d.historique.push({ type: 'REFUS_N1', quand: t(0.2), par: qui(VALIDEUR_N1[dep]), commentaire: refus })
      return deds.push(d)
    }
    if (rang >= 1 || statut === S.REFUSEE_N2)
      d.historique.push({ type: 'VALIDATION_N1', quand: t(0.15), par: qui(VALIDEUR_N1[dep]), commentaire: '' })
    if (rang >= 2 || statut === S.REFUSEE_N2) {
      d.categorie = categorie
      d.budget_id = budget
      const b = budgets.find((x) => x.id === budget)
      d.historique.push({ type: 'IMPUTATION', quand: t(0.4), par: qui('comptable'), commentaire: `${categorie} · ${b.nom}` })
    }
    if (statut === S.REFUSEE_N2) {
      d.historique.push({ type: 'REFUS_N2', quand: t(0.8), par: qui('valideur2'), commentaire: refus })
      return deds.push(d)
    }
    if (rang >= 3) d.historique.push({ type: 'VALIDATION_N2', quand: t(0.8), par: qui('valideur2'), commentaire: '' })
    if (rang >= 4) {
      const quand = new Date(envoye + (payeLe ?? 1.5) * JOUR)
      const jour = quand.toISOString().slice(0, 10)
      const ref = { VIREMENT: 'VIR-' + (40000 + deds.length * 37), CHEQUE: paiement.cheque || '0045' + deds.length, MOBILE: 'MP' + (2400000 + deds.length * 913), CASH: '' }[paiement.mode]
      d.paiement_effectue = {
        date: jour,
        mode: paiement.mode,
        reference: ref,
        banque: paiement.banque || '',
        compte: paiement.compte || '',
        operateur: paiement.operateur || '',
        numero: paiement.numero || '',
        frais: paiement.frais || '',
        observation: '',
        par: qui('tresorier'),
        le: quand.toISOString(),
      }
      d.historique.push({ type: 'PAIEMENT', quand: quand.toISOString(), par: qui('tresorier'), commentaire: ref ? `réf. ${ref}` : '' })
    }
    deds.push(d)
  }

  const vir = (banque, compte) => ({ mode: 'VIREMENT', banque, compte })
  const cash = { mode: 'CASH' }
  const mobile = (operateur, numero, frais) => ({ mode: 'MOBILE', operateur, numero, frais })
  const cheque = (n, banque) => ({ mode: 'CHEQUE', cheque: n, banque })

  // Logistique
  ded({ dep: 'LOG', jours: 38, benef: 'Quincaillerie Ravo', tel: '0341234567', paiement: vir('BOA', '00123456789'),
    lignes: [['Achat ciment 50 kg', 40, 32000], ['Gravillon 1 m³', 6, 85000], ['Eau en bonbonnes', 20, 4500]],
    statut: S.PAYEE, categorie: 'Achat', budget: 'b2' })
  ded({ dep: 'LOG', jours: 30, benef: 'Épicerie Andry', tel: '0349876543', paiement: cheque('004521', 'BFV-SG'),
    lignes: [['Ration mensuelle équipe chantier', 25, 45000]], statut: S.PAYEE, categorie: 'Ration', budget: 'b3' })
  ded({ dep: 'LOG', jours: 5, payeLe: 1.2, benef: 'Fournitures Plus', tel: '0334567890', paiement: vir('BNI', '00456789012'),
    lignes: [['Ramettes de papier A4', 20, 18000], ['Cartouches d’encre', 4, 70000]], statut: S.PAYEE, categorie: 'Matériel', budget: 'b6' })
  ded({ dep: 'LOG', jours: 16, benef: 'Fournitures Plus', tel: '0334567890', paiement: cash,
    lignes: [['Classeurs et chemises', 1, 100000]], statut: S.REFUSEE_N1, refus: 'Doublon avec la DED de fournitures du mois : déjà commandé.' })
  ded({ dep: 'LOG', jours: 12, benef: 'Quincaillerie Ravo', tel: '0341234567', paiement: vir('BOA', '00123456789'),
    lignes: [['Câble électrique 2,5 mm² (rouleau)', 10, 145000], ['Disjoncteurs 20 A', 25, 34000]], statut: S.A_PAYER, categorie: 'Achat', budget: 'b2' })
  ded({ dep: 'LOG', jours: 3.5, benef: 'Épicerie Rasoa', tel: '0345566778', paiement: cash,
    lignes: [['Ration équipe magasin', 10, 45000]], statut: S.A_PAYER, categorie: 'Ration', budget: 'b3' })
  ded({ dep: 'LOG', jours: 1.6, benef: 'Rakoto Jean', tel: '0341122233', paiement: mobile('MVola', '0341122233', 'SANS'),
    lignes: [['Transport de matériel Ankorondrano – Manandriana', 3, 120000], ['Manutention', 2, 60000]], statut: S.ATTENTE_N1 })
  ded({ dep: 'LOG', jours: 1, benef: 'Fournitures Plus', tel: '0334567890', paiement: vir('BNI', '00456789012'),
    lignes: [['Achat matériel bureau', 1, 210000]], statut: S.ATTENTE_COMPTABLE })

  // Technique
  ded({ dep: 'TEC', jours: 33, benef: 'Station Jovena', tel: '0342030040', paiement: vir('BOA', '00987654321'),
    lignes: [['Carburant groupe électrogène (litres)', 240, 5200]], statut: S.PAYEE, categorie: 'Carburant', budget: 'b5' })
  ded({ dep: 'TEC', jours: 18, benef: 'Station Jovena', tel: '0342030040', paiement: vir('BOA', '00987654321'),
    lignes: [['Carburant véhicules d’intervention (litres)', 300, 5200]], statut: S.PAYEE, categorie: 'Carburant', budget: 'b5' })
  ded({ dep: 'TEC', jours: 2.6, benef: 'Rabe Tiana', tel: '0321145678', paiement: mobile('Orange Money', '0321145678', 'AVEC'),
    lignes: [['Entretien climatisation salle serveur', 1, 790000]], statut: S.A_PAYER, categorie: 'Maintenance', budget: 'b7' })
  ded({ dep: 'TEC', jours: 3, benef: 'Station Jovena', tel: '0342030040', paiement: vir('BOA', '00987654321'),
    lignes: [['Carburant groupe électrogène (litres)', 120, 5200]], statut: S.ATTENTE_N2, categorie: 'Carburant', budget: 'b5' })
  ded({ dep: 'TEC', jours: 1, benef: 'Quincaillerie Ravo', tel: '0341234567', paiement: vir('BOA', '00123456789'),
    lignes: [['Colliers de serrage (paquet)', 10, 12000], ['Ruban isolant', 20, 6000], ['Chevilles et vis', 5, 20000]], statut: S.ATTENTE_N1 })

  // Direction
  ded({ dep: 'DIR', jours: 25, benef: 'Telma Boutique', tel: '0340011122', paiement: cash,
    lignes: [['Crédit téléphonique direction', 1, 860000]], statut: S.PAYEE, categorie: 'Crédit téléphonique', budget: 'b4' })
  ded({ dep: 'DIR', jours: 14, benef: 'Traiteur Hasy', tel: '0343344455', paiement: cheque('004530', 'BFV-SG'),
    lignes: [['Pause-café réunion de direction', 16, 20000]], statut: S.PAYEE, categorie: 'Ration', budget: 'b1' })
  ded({ dep: 'DIR', jours: 4, benef: 'Rakoto Solo', tel: '0321234567', paiement: mobile('Orange Money', '0321234567', 'SANS'),
    lignes: [['Recharge crédit téléphonique équipe', 6, 30000]], statut: S.A_PAYER, categorie: 'Crédit téléphonique', budget: 'b4' })
  ded({ dep: 'DIR', jours: 1.8, benef: 'Traiteur Hasy', tel: '0343344455', paiement: cheque('', 'BFV-SG'),
    lignes: [['Ration réception clients', 19, 20000]], statut: S.ATTENTE_N2, categorie: 'Ration', budget: 'b1' })
  ded({ dep: 'DIR', jours: 1, benef: 'Traiteur Hasy', tel: '0343344455', paiement: cheque('', 'BFV-SG'),
    lignes: [['Déjeuner partenaires', 13, 40000]], statut: S.ATTENTE_COMPTABLE })

  // Numéros dans l'ordre des dates, comme en vrai.
  specs.sort((a, b) => b.jours - a.jours).forEach(creer)

  // Un brouillon de Mme Hasina
  const brouillon = new Date(maintenant - 0.5 * JOUR).toISOString()
  deds.push({
    id: 'brouillon1',
    reference: null,
    statut: S.BROUILLON,
    departement: 'LOG',
    saisisseur: qui('hasina'),
    beneficiaire: { nom: 'Quincaillerie Ravo', telephone: '0341234567' },
    paiement: { mode: 'VIREMENT', banque: 'BOA', compte: '00123456789' },
    lignes: [{ libelle: 'Clous et vis assortis', qte: 4, pu: 25000 }],
    cree_le: brouillon,
    modifie_le: brouillon,
    envoye_le: null,
    historique: [],
  })

  return { version: 1, modifie_le: new Date().toISOString(), compteurs, beneficiaires, budgets, deds }
}

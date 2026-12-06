import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { abonner, donnees, rafraichir } from '../donnees/service.js'
import { RAFRAICHISSEMENT_MS } from '../config.js'
import { STATUTS as S, SEUIL_ALERTE, SEUIL_BLOCAGE } from '../donnees/references.js'
import { date, dateHeure, pourcent } from '../format.js'
import { IconeAlerte, IconeCoche, IconeCroix, IconeInfo } from './Icones.jsx'

// ---------- Données en direct ----------
// Toute la page se redessine dès qu'une donnée change (ici, dans un autre onglet ou après 30 s).
export function useDonnees() {
  const version = useSyncExternalStore(abonner, () => donnees().modifie_le)
  useEffect(() => {
    const t = setInterval(rafraichir, RAFRAICHISSEMENT_MS)
    const visible = () => document.visibilityState === 'visible' && rafraichir()
    document.addEventListener('visibilitychange', visible)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [])
  return version
}

// ---------- Champ de formulaire ----------
export function Champ({ id, label, facultatif, erreur, aide, children, className = '' }) {
  return (
    <div className={`champ ${className}`}>
      {label && (
        <label htmlFor={id}>
          {label}
          {facultatif && <span className="facultatif"> (facultatif)</span>}
        </label>
      )}
      {children}
      {erreur ? (
        <span className="message-champ" id={id ? id + '-erreur' : undefined} role="alert">
          {erreur}
        </span>
      ) : (
        aide && <span className="aide-champ">{aide}</span>
      )}
    </div>
  )
}

// ---------- Fenêtre (modale) ----------
export function Fenetre({ titre, onFermer, children, pied, large = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const avant = document.activeElement
    const premier = ref.current?.querySelector('input:not([readonly]), select, textarea, button:not(.fermer-fenetre)')
    ;(premier || ref.current)?.focus()
    const touche = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onFermer()
      }
    }
    document.addEventListener('keydown', touche)
    return () => {
      document.removeEventListener('keydown', touche)
      avant?.focus?.()
    }
  }, [])
  return (
    <div className="voile" onMouseDown={(e) => e.target === e.currentTarget && onFermer()}>
      <div className={`fenetre ${large ? 'large' : ''}`} role="dialog" aria-modal="true" aria-label={titre} ref={ref} tabIndex={-1}>
        <div className="fenetre-entete">
          <h2>{titre}</h2>
          <button type="button" className="fermer-fenetre" onClick={onFermer} aria-label="Fermer">
            ×
          </button>
        </div>
        <div className="fenetre-corps">{children}</div>
        {pied && <div className="fenetre-pied">{pied}</div>}
      </div>
    </div>
  )
}

// ---------- Bandeau de message ----------
export function Bandeau({ genre = 'bleu', titre, children, onFermer }) {
  const Icone = genre === 'vert' ? IconeCoche : genre === 'rouge' ? IconeCroix : genre === 'orange' ? IconeAlerte : IconeInfo
  return (
    <div className={`bandeau ${genre}`} role={genre === 'rouge' ? 'alert' : 'status'}>
      <Icone />
      <div>
        {titre && <div className="titre">{titre}</div>}
        {children && <div>{children}</div>}
      </div>
      {onFermer && (
        <button type="button" className="fermer" onClick={onFermer} aria-label="Fermer le message">
          ×
        </button>
      )}
    </div>
  )
}

// ---------- Statut d'une DED ----------
const PHRASES = {
  [S.BROUILLON]: ['Brouillon (pas encore envoyée)', 'gris', 0],
  [S.ATTENTE_N1]: ['Chez le Valideur N1', '', 1],
  [S.ATTENTE_COMPTABLE]: ['Chez le Comptable', '', 2],
  [S.ATTENTE_N2]: ['Chez le Valideur N2', '', 3],
  [S.A_PAYER]: ['À payer (Trésorerie)', '', 4],
  [S.PAYEE]: ['Payée', 'vert', 5],
  [S.REFUSEE_N1]: ['Refusée par le Valideur N1', 'rouge', 1],
  [S.REFUSEE_N2]: ['Refusée par le Valideur N2', 'rouge', 3],
}

export function phraseStatut(d) {
  const [phrase] = PHRASES[d.statut] || ['—']
  if (d.statut === S.PAYEE && d.paiement_effectue?.date) return `Payée le ${date(d.paiement_effectue.date)}`
  return phrase
}

export function motifRefus(d) {
  if (d.statut !== S.REFUSEE_N1 && d.statut !== S.REFUSEE_N2) return ''
  const h = [...d.historique].reverse().find((x) => x.type === 'REFUS_N1' || x.type === 'REFUS_N2')
  return h?.commentaire || ''
}

// « Où en est-elle ? » : 5 points + une phrase (colonne de « Mes demandes »).
export function OuEnEst({ d, avecMotif = true }) {
  const [, couleur, faits] = PHRASES[d.statut] || ['', '', 0]
  const refus = couleur === 'rouge'
  const motif = avecMotif ? motifRefus(d) : ''
  const titre = phraseStatut(d)
  return (
    <div className="ou-en-est">
      <span className={`points ${couleur === 'vert' ? 'vert' : ''}`} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => {
          let c = ''
          if (refus && i === faits) c = 'refus'
          else if (i < faits) c = 'fait'
          else if (i === faits && d.statut !== S.BROUILLON && !refus && faits < 5) c = 'courant'
          return <span key={i} className={c} />
        })}
      </span>
      <span className={`phrase ${couleur}`}>{titre}</span>
      {motif && <span className="motif">Motif : {motif}</span>}
    </div>
  )
}

export function PastilleStatut({ d }) {
  const [, couleur] = PHRASES[d.statut] || ['', '']
  return <span className={`pastille ${couleur || 'bleu'}`}>{phraseStatut(d)}</span>
}

// Suivi détaillé, étape par étape (fiche d'une DED).
const ETAPES = [
  { nom: 'Envoyée', types: ['ENVOI'] },
  { nom: 'Validation Niveau 1', types: ['VALIDATION_N1', 'REFUS_N1'] },
  { nom: 'Imputation par le Comptable', types: ['IMPUTATION'] },
  { nom: 'Contrôle budgétaire Niveau 2', types: ['VALIDATION_N2', 'REFUS_N2'] },
  { nom: 'Paiement', types: ['PAIEMENT'] },
]

export function Etapes({ d }) {
  const refusee = d.statut === S.REFUSEE_N1 || d.statut === S.REFUSEE_N2
  let premierEnAttente = true
  return (
    <ol className="etapes">
      {ETAPES.map((e) => {
        const h = [...d.historique].reverse().find((x) => e.types.includes(x.type))
        let classe = 'attente'
        let quand = refusee ? 'Non atteinte' : 'En attente'
        if (h) {
          classe = h.type.startsWith('REFUS') ? 'refus' : 'fait'
          quand = `${dateHeure(h.quand)} · ${h.par.nom}`
        } else if (premierEnAttente && !refusee && d.statut !== S.BROUILLON) {
          classe = 'courant'
          quand = 'En cours'
          premierEnAttente = false
        }
        const libelle = h?.type === 'REFUS_N1' || h?.type === 'REFUS_N2' ? `${e.nom} : refusée` : e.nom
        return (
          <li key={e.nom} className={classe}>
            <span className="rond">{classe === 'fait' ? <IconeCoche /> : classe === 'refus' ? <IconeCroix /> : null}</span>
            <div>
              <div className="nom-etape">{libelle}</div>
              <div className="quand">{quand}</div>
              {h?.commentaire && (
                <div className="commentaire">{h.type.startsWith('REFUS') ? `Motif : ${h.commentaire}` : h.commentaire}</div>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

// ---------- Jauge de budget ----------
export function etatTaux(t) {
  if (t > SEUIL_BLOCAGE + 1e-9) return 'depasse'
  if (t >= SEUIL_ALERTE) return 'attention'
  return 'ok'
}

export function PastilleBudget({ taux, cloture }) {
  if (cloture) return <span className="pastille">Clôturé</span>
  const e = etatTaux(taux)
  if (e === 'depasse') return <span className="pastille rouge">Dépassé</span>
  if (e === 'attention') return <span className="pastille orange">Attention</span>
  return <span className="pastille vert">OK</span>
}

export function Jauge({ taux, avant = null, epaisse = false, legende = null, etiquette }) {
  const largeur = Math.min(100, Math.max(0, taux))
  return (
    <div className={`jauge ${etatTaux(taux)} ${epaisse ? 'epaisse' : ''}`}>
      <div className="piste" role="img" aria-label={etiquette || `${pourcent(taux)} du budget utilisé`}>
        {avant !== null && <span className="barre avant" style={{ width: `${Math.min(100, Math.max(0, avant))}%` }} />}
        <span className="barre" style={{ width: `${largeur}%` }} />
        {avant !== null && <span className="repere" style={{ left: `calc(${Math.min(100, avant)}% - 1px)` }} />}
      </div>
      {legende && <div className="legende">{legende}</div>}
    </div>
  )
}

// Message affiché quelques secondes après une action.
export function useMessage() {
  const [message, setMessage] = useState(null)
  useEffect(() => {
    if (!message || message.garder) return
    const t = setTimeout(() => setMessage(null), 8000)
    return () => clearTimeout(t)
  }, [message])
  return [message, setMessage]
}

// ---------- En-tête d'écran ----------
export function EntetePage({ titre, sousTitre, actions, montrerMenu }) {
  return (
    <header className="entete-page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {montrerMenu && (
          <button type="button" className="btn petit bouton-menu" onClick={montrerMenu} aria-label="Afficher le menu">
            ☰
          </button>
        )}
        <div>
          <h1>{titre}</h1>
          {sousTitre && <p className="sous-titre">{sousTitre}</p>}
        </div>
      </div>
      {actions && <div className="entete-actions">{actions}</div>}
    </header>
  )
}

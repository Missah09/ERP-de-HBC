import { SEUIL_ALERTE, SEUIL_BLOCAGE } from '../donnees/references.js'
import {
  budgetPar,
  engageSur,
  fileN2,
  montantDed,
  nomDepartement,
  refuserN2,
  tauxBudget,
  traiteesN2,
  validerN2,
} from '../donnees/service.js'
import { ariary, libellePeriode, pourcent } from '../format.js'
import EcranValidation from '../composants/EcranValidation.jsx'
import { InfosDed, LignesDed } from '../composants/FicheDed.jsx'
import { Bandeau, Etapes, Jauge, PastilleStatut } from '../composants/Communs.jsx'

function periodeLisible(p) {
  const [annee, t] = String(p || '').split('-T')
  return annee ? libellePeriode({ annee, trimestre: t }) : ''
}

// Contrôle budgétaire : ce que la DED ferait au budget (avant / après validation).
function ControleBudget({ d }) {
  const b = budgetPar(d.budget_id)
  if (!b) return <Bandeau genre="rouge" titre="Budget introuvable">Le budget de cette DED n’existe plus.</Bandeau>
  const montant = montantDed(d)
  const dejaComptee = d.statut === 'A_PAYER' || d.statut === 'PAYEE'
  const avant = dejaComptee ? tauxBudget(b) - (montant / b.montant) * 100 : tauxBudget(b)
  const apres = dejaComptee ? tauxBudget(b) : tauxBudget(b, montant)
  const engage = dejaComptee ? engageSur(b.id) - montant : engageSur(b.id)
  const genre = apres > SEUIL_BLOCAGE ? 'rouge' : apres >= SEUIL_ALERTE ? 'orange' : 'vert'
  const titre = apres > SEUIL_BLOCAGE ? 'Budget dépassé' : apres >= SEUIL_ALERTE ? 'Alerte budget' : 'Budget suffisant'
  const legende = (
    <>
      <span>
        Avant : <strong>{pourcent(avant)}</strong>
      </span>
      <span>
        Après validation : <strong>{pourcent(apres)}</strong>
      </span>
    </>
  )
  return (
    <div className={`bandeau ${genre}`} style={{ display: 'block' }}>
      <div className="titre" style={{ marginBottom: 8 }}>
        {titre}
      </div>
      <Jauge taux={apres} avant={avant} epaisse legende={legende} etiquette={`Budget utilisé : ${pourcent(avant)} avant, ${pourcent(apres)} après`} />
      <p style={{ margin: '8px 0 0', fontSize: 12 }}>
        {b.nom} ({nomDepartement(b.departement)}, {periodeLisible(b.periode)}) : {ariary(engage)} déjà engagés sur {ariary(b.montant)}.{' '}
        {dejaComptee
          ? ''
          : apres > SEUIL_BLOCAGE
            ? `Cette DED dépasserait le budget de ${ariary(engage + montant - b.montant)}.`
            : `Il resterait ${ariary(b.montant - engage - montant)} après cette DED.`}
      </p>
    </div>
  )
}

function Detail({ d }) {
  const b = budgetPar(d.budget_id)
  return (
    <>
      <div className="detail-entete">
        <h2>DED {d.reference}</h2>
        <PastilleStatut d={d} />
      </div>
      <dl className="infos" style={{ marginBottom: 16 }}>
        <dt>Catégorie</dt>
        <dd>{d.categorie}</dd>
        <dt>Imputation</dt>
        <dd>{b?.nom || '—'}</dd>
        <dt>Montant de la DED</dt>
        <dd className="nombre" style={{ fontWeight: 700 }}>
          {ariary(montantDed(d))}
        </dd>
      </dl>
      {d.budget_id && <ControleBudget d={d} />}
      <h3 className="section-titre">Lignes de la demande</h3>
      <LignesDed d={d} />
      <InfosDed d={d} avecImputation={false} />
      <h3 className="section-titre">Suivi</h3>
      <Etapes d={d} />
    </>
  )
}

export default function ValideurN2({ moi, montrerMenu }) {
  const apresDe = (d) => tauxBudget(budgetPar(d.budget_id), montantDed(d))
  return (
    <EcranValidation
      titre="Contrôle budgétaire — Niveau 2"
      montrerMenu={montrerMenu}
      file={fileN2()}
      traitees={traiteesN2()}
      sousLigne={(d) => `${d.categorie || '—'} · ${nomDepartement(d.departement)}`}
      Detail={Detail}
      valider={(id, c) => validerN2(moi, id, c)}
      refuser={(id, m) => refuserN2(moi, id, m)}
      apresValidation="Elle part à la Trésorerie, dans l’état à payer."
      libelleValider={(d) => (apresDe(d) >= SEUIL_ALERTE ? 'Valider malgré l’alerte' : 'Valider')}
      blocage={(d) =>
        apresDe(d) > SEUIL_BLOCAGE
          ? `Cette DED ferait passer le budget à ${pourcent(apresDe(d))}. Refusez-la, ou demandez au Comptable d’augmenter le budget ; elle pourra alors être validée.`
          : ''
      }
    />
  )
}

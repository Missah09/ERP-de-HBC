import { budgetPar, montantDed, resumePaiement, nomDepartement } from '../donnees/service.js'
import { nomMode } from '../donnees/references.js'
import { ariary, date, dateHeure, nombre, telephone } from '../format.js'
import { Etapes, PastilleStatut } from './Communs.jsx'

// Détail d'une DED : lignes, bénéficiaire, paiement, imputation, suivi.
export function LignesDed({ d }) {
  return (
    <>
      <table className="lignes-detail">
        <tbody>
          {d.lignes.map((l, i) => (
            <tr key={i}>
              <td>
                {l.libelle || <em>(sans libellé)</em>}
                <div className="sous-ligne nombre">
                  {nombre(l.qte, 2)} × {ariary(l.pu)}
                </div>
              </td>
              <td className="droite nombre">{ariary((l.qte || 0) * (l.pu || 0))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="total">
        <span className="etiquette">Total</span>
        <span className="valeur">{ariary(montantDed(d))}</span>
      </div>
    </>
  )
}

export function InfosDed({ d, avecDemandeur = true, avecImputation = true }) {
  const b = d.budget_id ? budgetPar(d.budget_id) : null
  const p = d.paiement_effectue
  return (
    <dl className="infos">
      {avecDemandeur && (
        <>
          <dt>Département</dt>
          <dd>{nomDepartement(d.departement)}</dd>
          <dt>Saisie par</dt>
          <dd>{d.saisisseur?.nom}</dd>
          <dt>Date d'envoi</dt>
          <dd>{d.envoye_le ? dateHeure(d.envoye_le) : 'Pas encore envoyée'}</dd>
        </>
      )}
      <dt>Bénéficiaire</dt>
      <dd>{d.beneficiaire?.nom || '—'}</dd>
      <dt>Téléphone</dt>
      <dd className="nombre">{telephone(d.beneficiaire?.telephone) || '—'}</dd>
      <dt>Moyen de paiement</dt>
      <dd>{resumePaiement(d.paiement)}</dd>
      {avecImputation && d.categorie && (
        <>
          <dt>Catégorie</dt>
          <dd>{d.categorie}</dd>
          <dt>Imputation</dt>
          <dd>{b ? b.nom : '—'}</dd>
        </>
      )}
      {p && (
        <>
          <dt>Payée le</dt>
          <dd>
            {date(p.date)} · {nomMode(p.mode)}
            {p.reference ? ` · réf. ${p.reference}` : ''}
          </dd>
          {p.observation && (
            <>
              <dt>Observation</dt>
              <dd>{p.observation}</dd>
            </>
          )}
        </>
      )}
    </dl>
  )
}

export default function FicheDed({ d, avecSuivi = true }) {
  return (
    <div>
      <div className="detail-entete">
        <h2>{d.reference ? `DED ${d.reference}` : 'Brouillon'}</h2>
        <PastilleStatut d={d} />
      </div>
      <LignesDed d={d} />
      <InfosDed d={d} />
      {avecSuivi && d.statut !== 'BROUILLON' && (
        <>
          <h3 className="section-titre">Suivi</h3>
          <Etapes d={d} />
        </>
      )}
    </div>
  )
}

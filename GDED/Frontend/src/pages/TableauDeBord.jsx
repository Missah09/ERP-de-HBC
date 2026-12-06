import { useState } from 'react'
import { CATEGORIES, DEPARTEMENTS, STATUTS as S } from '../donnees/references.js'
import { budgets, dateEtape, donnees, montantDed, nomDepartement, perimetreTableau, tauxBudget } from '../donnees/service.js'
import { MOIS, ariary, cleePeriode, dateHeure, pourcent, trimestreDe } from '../format.js'
import { EntetePage, Jauge } from '../composants/Communs.jsx'

const ENGAGEES = [S.A_PAYER, S.PAYEE]

const ACTIONS = {
  ENVOI: 'envoyée',
  VALIDATION_N1: 'validée (N1)',
  REFUS_N1: 'refusée (N1)',
  IMPUTATION: 'imputée',
  VALIDATION_N2: 'validée (N2)',
  REFUS_N2: 'refusée (N2)',
  PAIEMENT: 'payée',
}

const dansLeMois = (iso, annee, mois) => {
  if (!iso) return false
  const d = new Date(iso)
  return d.getFullYear() === annee && d.getMonth() === mois
}

export default function TableauDeBord({ moi, montrerMenu, aller }) {
  const maintenant = new Date()
  const [mois, setMois] = useState(maintenant.getMonth())
  const [annee, setAnnee] = useState(maintenant.getFullYear())

  const perimetre = perimetreTableau(moi)
  const toutes = donnees().deds.filter((d) => !perimetre || d.departement === perimetre)
  const envoyees = toutes.filter((d) => d.envoye_le)

  const duMois = envoyees.filter((d) => dansLeMois(d.envoye_le, annee, mois))
  const precedent = new Date(annee, mois - 1, 1)
  const duMoisPrecedent = envoyees.filter((d) => dansLeMois(d.envoye_le, precedent.getFullYear(), precedent.getMonth()))
  // Engagé = validé par le Valideur N2 pendant le mois choisi.
  const engageesMois = envoyees.filter((d) => ENGAGEES.includes(d.statut) && dansLeMois(dateEtape(d, ['VALIDATION_N2']), annee, mois))
  const montantEngage = engageesMois.reduce((t, d) => t + montantDed(d), 0)
  const evolution = duMoisPrecedent.length ? Math.round(((duMois.length - duMoisPrecedent.length) / duMoisPrecedent.length) * 100) : null

  const enAttente = envoyees.filter((d) => [S.ATTENTE_N1, S.ATTENTE_COMPTABLE, S.ATTENTE_N2].includes(d.statut))

  const periode = cleePeriode(trimestreDe())
  const budgetsActifs = budgets().filter((b) => !b.cloture && b.periode === periode && (!perimetre || b.departement === perimetre))
  const moyenne = budgetsActifs.length ? budgetsActifs.reduce((t, b) => t + tauxBudget(b), 0) / budgetsActifs.length : 0

  const parCategorie = CATEGORIES.map((c) => ({
    nom: c,
    montant: engageesMois.filter((d) => d.categorie === c).reduce((t, d) => t + montantDed(d), 0),
  })).sort((a, b) => b.montant - a.montant)
  const maxCategorie = Math.max(1, ...parCategorie.map((c) => c.montant))

  const parDepartement = DEPARTEMENTS.map((d) => ({
    ...d,
    montant: engageesMois.filter((x) => x.departement === d.code).reduce((t, x) => t + montantDed(x), 0),
  }))
    .filter((d) => d.montant > 0)
    .sort((a, b) => b.montant - a.montant)

  const circuit = [
    { nom: 'En saisie (brouillons)', n: toutes.filter((d) => d.statut === S.BROUILLON).length },
    { nom: 'Chez le Valideur N1', n: toutes.filter((d) => d.statut === S.ATTENTE_N1).length },
    { nom: 'Chez le Comptable', n: toutes.filter((d) => d.statut === S.ATTENTE_COMPTABLE).length },
    { nom: 'Chez le Valideur N2', n: toutes.filter((d) => d.statut === S.ATTENTE_N2).length },
    { nom: 'À payer (Trésorerie)', n: toutes.filter((d) => d.statut === S.A_PAYER).length, couleur: 'var(--orange-barre)' },
    {
      nom: `Payées en ${MOIS[mois].toLowerCase()}`,
      n: toutes.filter((d) => d.statut === S.PAYEE && dansLeMois(d.paiement_effectue?.date, annee, mois)).length,
      couleur: 'var(--vert-barre)',
    },
    {
      nom: `Refusées en ${MOIS[mois].toLowerCase()}`,
      n: duMois.filter((d) => d.statut === S.REFUSEE_N1 || d.statut === S.REFUSEE_N2).length,
      couleur: 'var(--rouge)',
    },
  ]

  const activite = toutes
    .flatMap((d) => d.historique.map((h) => ({ d, h })))
    .sort((a, b) => b.h.quand.localeCompare(a.h.quand))
    .slice(0, 40)

  const annees = [maintenant.getFullYear() - 1, maintenant.getFullYear()]

  return (
    <>
      <EntetePage
        titre="Tableau de bord général"
        sousTitre={perimetre ? `Département ${nomDepartement(perimetre)}` : 'Tous les départements'}
        montrerMenu={montrerMenu}
        actions={
          <>
            <label className="filtre">
              <span>Mois</span>
              <select value={mois} onChange={(e) => setMois(Number(e.target.value))}>
                {MOIS.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label className="filtre">
              <span>Année</span>
              <select value={annee} onChange={(e) => setAnnee(Number(e.target.value))}>
                {annees.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
          </>
        }
      />

      <div className="indicateurs">
        <div className="indicateur">
          <div className="titre">DED du mois</div>
          <div className="valeur">{duMois.length}</div>
          <div className="detail">
            {evolution === null ? 'aucune le mois précédent' : `${evolution >= 0 ? '+' : ''}${evolution} % par rapport à ${MOIS[precedent.getMonth()].toLowerCase()}`}
          </div>
        </div>
        <div className="indicateur">
          <div className="titre">Montant engagé</div>
          <div className="valeur">{ariary(montantEngage)}</div>
          <div className="detail">
            {engageesMois.length} DED validée{engageesMois.length > 1 ? 's' : ''} par le Valideur N2 ce mois-ci
          </div>
        </div>
        <div className="indicateur">
          <div className="titre">En attente de validation</div>
          <div className="valeur">{enAttente.length}</div>
          <div className="detail">Valideur N1, Comptable et Valideur N2</div>
        </div>
        <div className="indicateur">
          <div className="titre">Budget consommé (moyenne)</div>
          <div className="valeur">{pourcent(moyenne)}</div>
          <div className="detail">
            {budgetsActifs.length} budget{budgetsActifs.length > 1 ? 's' : ''} ouvert{budgetsActifs.length > 1 ? 's' : ''} ce trimestre
          </div>
        </div>
      </div>

      <div className="deux-colonnes zone">
        <section className="carte etire">
          <h2 className="carte-titre">
            Répartition par catégorie
            <span className="aide">Montant engagé en {MOIS[mois].toLowerCase()}</span>
          </h2>
          <div className="defile">
          {montantEngage === 0 ? (
            <p className="vide">Aucune DED engagée ce mois-ci.</p>
          ) : (
            parCategorie.map((c) => (
              <div className="ligne-budget" key={c.nom}>
                <div className="haut" style={{ marginBottom: 6 }}>
                  <span className="nom">{c.nom}</span>
                  <span className="nombre" style={{ fontWeight: 600, color: c.montant ? 'var(--anthracite)' : 'var(--gris-texte)' }}>
                    {ariary(c.montant)}
                  </span>
                </div>
                <div className="jauge">
                  <div className="piste">
                    <span className="barre" style={{ width: `${(c.montant / maxCategorie) * 100}%` }} />
                  </div>
                </div>
              </div>
            ))
          )}
          </div>
        </section>

        <div className="colonne">
          {!perimetre && (
            <section className="carte reduit">
              <h2 className="carte-titre">
                Répartition par département
                <span className="aide">Part du montant engagé</span>
              </h2>
              <div className="defile">
              {parDepartement.length === 0 ? (
                <p className="vide">Aucune DED engagée ce mois-ci.</p>
              ) : (
                <ul className="liste-simple">
                  {parDepartement.map((d) => (
                    <li key={d.code}>
                      <span>{d.nom}</span>
                      <span className="nombre">
                        <strong style={{ color: 'var(--bleu-fonce)' }}>{pourcent((d.montant / montantEngage) * 100)}</strong>
                        <span className="sous-ligne"> · {ariary(d.montant)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              </div>
            </section>
          )}

          <section className="carte reduit">
            <h2 className="carte-titre">Avancement du circuit</h2>
            <ul className="liste-simple defile">
              {circuit.map((c) => (
                <li key={c.nom}>
                  <span>
                    <span className="puce" style={{ background: c.couleur || 'var(--bleu-hbc)' }} />
                    {c.nom}
                  </span>
                  <strong className="nombre">{c.n}</strong>
                </li>
              ))}
            </ul>
          </section>

          <section className="carte etire">
            <h2 className="carte-titre">Activité récente</h2>
            <div className="defile">
            {activite.length === 0 ? (
              <p className="vide">Aucune activité.</p>
            ) : (
              <ul className="liste-simple">
                {activite.map(({ d, h }, i) => (
                  <li key={i}>
                    <span>
                      <span className="reference">{d.reference}</span>
                      <div className="sous-ligne">
                        {nomDepartement(d.departement)} · {ACTIONS[h.type]} par {h.par.nom} · {dateHeure(h.quand)}
                      </div>
                    </span>
                    <strong className="nombre">{ariary(montantDed(d))}</strong>
                  </li>
                ))}
              </ul>
            )}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

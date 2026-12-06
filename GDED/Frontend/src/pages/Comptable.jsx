import { useState } from 'react'
import { CATEGORIES } from '../donnees/references.js'
import {
  ErreurValidation,
  budgetPar,
  budgetsPourDed,
  fileComptable,
  imputer,
  libelleDed,
  montantDed,
  nomDepartement,
  tauxBudget,
  traiteesComptable,
} from '../donnees/service.js'
import { ariary, pourcent } from '../format.js'
import { Bandeau, EntetePage, Fenetre, Jauge, PastilleStatut, etatTaux, useMessage } from '../composants/Communs.jsx'
import FicheDed from '../composants/FicheDed.jsx'

const periodeCourte = (p) => String(p || '').replace(/^(\d{4})-(T\d)$/, '$2 $1')

export default function Comptable({ moi, montrerMenu, aller }) {
  const file = fileComptable()
  const traitees = traiteesComptable()
  const [choix, setChoix] = useState({}) // id → { categorie, budget }
  const [erreurs, setErreurs] = useState({}) // id → { categorie, budget, general }
  const [ouverte, setOuverte] = useState(null)
  const [message, setMessage] = useMessage()

  const changer = (d, champ, valeur) => {
    setChoix((c) => {
      const actuel = { ...(c[d.id] || {}), [champ]: valeur }
      if (champ === 'categorie') {
        // Un seul budget possible : on le choisit tout de suite.
        const possibles = budgetsPourDed(d, valeur)
        actuel.budget = possibles.length === 1 ? possibles[0].id : ''
      }
      return { ...c, [d.id]: actuel }
    })
    setErreurs((e) => ({ ...e, [d.id]: undefined }))
  }

  const valider = (d) => {
    const c = choix[d.id] || {}
    try {
      imputer(moi, d.id, c.categorie, c.budget)
      const b = budgetPar(c.budget)
      setMessage({ genre: 'vert', titre: `DED ${d.reference} imputée sur « ${b.nom} »`, texte: 'Elle part chez le Valideur N2 pour le contrôle budgétaire.' })
    } catch (e) {
      if (e instanceof ErreurValidation) setErreurs((x) => ({ ...x, [d.id]: { ...e.champs, general: e.message } }))
      else throw e
    }
  }

  const dedOuverte = ouverte ? [...file, ...traitees].find((x) => x.id === ouverte) : null

  return (
    <>
      <EntetePage
        titre="Imputation comptable"
        sousTitre="Choisissez la catégorie et le budget de chaque DED validée par le Valideur N1."
        montrerMenu={montrerMenu}
        actions={
          <button type="button" className="btn" onClick={() => aller('budgets')}>
            Gérer les budgets
          </button>
        }
      />
      {message && (
        <Bandeau genre={message.genre} titre={message.titre} onFermer={() => setMessage(null)}>
          {message.texte}
        </Bandeau>
      )}

      <div className="zone zone-pile">
      <section className="carte etire">
        <h2 className="carte-titre">
          DED à imputer
          <span className="pastille bleu">{file.length}</span>
        </h2>
        {file.length === 0 ? (
          <p className="vide">Aucune DED à imputer. Les DED validées par le Valideur N1 apparaîtront ici automatiquement.</p>
        ) : (
          <div className="defile">
            <table className="tableau tableau-imputation">
              <thead>
                <tr>
                  <th scope="col">Référence</th>
                  <th scope="col">Libellé</th>
                  <th scope="col" className="droite">
                    Montant
                  </th>
                  <th scope="col">Catégorie</th>
                  <th scope="col">Imputation budgétaire</th>
                  <th scope="col" style={{ minWidth: 170 }}>
                    Budget après
                  </th>
                  <th scope="col">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {file.map((d) => {
                  const c = choix[d.id] || {}
                  const e = erreurs[d.id] || {}
                  const possibles = c.categorie ? budgetsPourDed(d, c.categorie) : []
                  const b = c.budget ? budgetPar(c.budget) : null
                  const apres = b ? tauxBudget(b, montantDed(d)) : null
                  return (
                    <tr key={d.id}>
                      <td>
                        <button type="button" className="btn-lien reference" onClick={() => setOuverte(d.id)} title="Voir le détail">
                          {d.reference}
                        </button>
                      </td>
                      <td>
                        {libelleDed(d)}
                        <div className="sous-ligne">
                          {nomDepartement(d.departement)} · {d.saisisseur.nom}
                        </div>
                      </td>
                      <td className="droite nombre" style={{ fontWeight: 600 }}>
                        {ariary(montantDed(d))}
                      </td>
                      <td>
                        <select
                          className={`liste ${e.categorie ? 'erreur' : ''}`}
                          value={c.categorie || ''}
                          onChange={(ev) => changer(d, 'categorie', ev.target.value)}
                          aria-label={`Catégorie de la DED ${d.reference}`}
                        >
                          <option value="">Choisir…</option>
                          {CATEGORIES.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                        {e.categorie && <div className="message-champ">{e.categorie}</div>}
                      </td>
                      <td>
                        <select
                          className={`liste ${e.budget ? 'erreur' : ''}`}
                          value={c.budget || ''}
                          disabled={!c.categorie}
                          onChange={(ev) => changer(d, 'budget', ev.target.value)}
                          aria-label={`Budget de la DED ${d.reference}`}
                        >
                          <option value="">{!c.categorie ? 'Catégorie d’abord' : possibles.length ? 'Choisir un budget…' : 'Aucun budget'}</option>
                          {possibles.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.nom} – {periodeCourte(x.periode)}
                            </option>
                          ))}
                        </select>
                        {c.categorie && possibles.length === 0 && (
                          <div className="aide-champ">
                            Pas de budget « {c.categorie} » pour {nomDepartement(d.departement)}.{' '}
                            <button type="button" className="btn-lien" style={{ padding: 0, minHeight: 0 }} onClick={() => aller('budgets')}>
                              Créer le budget
                            </button>
                          </div>
                        )}
                        {e.budget && <div className="message-champ">{e.budget}</div>}
                      </td>
                      <td>
                        {b ? (
                          <>
                            <Jauge taux={apres} legende={<span>{pourcent(apres)} de {ariary(b.montant)}</span>} />
                            {etatTaux(apres) === 'depasse' && (
                              <div className="message-champ">Dépasserait le budget : le Valideur N2 ne pourra pas valider.</div>
                            )}
                          </>
                        ) : (
                          <span className="sous-ligne">—</span>
                        )}
                      </td>
                      <td>
                        <button type="button" className={`btn petit ${c.categorie && c.budget ? 'principal' : ''}`} onClick={() => valider(d)}>
                          Valider
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="carte etire">
        <h2 className="carte-titre">Déjà traitées</h2>
        {traitees.length === 0 ? (
          <p className="vide">Aucune DED imputée pour l’instant.</p>
        ) : (
          <div className="defile">
            <table className="tableau">
              <thead>
                <tr>
                  <th scope="col">Référence</th>
                  <th scope="col">Libellé</th>
                  <th scope="col" className="droite">
                    Montant
                  </th>
                  <th scope="col">Catégorie</th>
                  <th scope="col">Imputation</th>
                  <th scope="col" style={{ minWidth: 160 }}>
                    Budget
                  </th>
                  <th scope="col">Où en est-elle ?</th>
                </tr>
              </thead>
              <tbody>
                {traitees.slice(0, 60).map((d) => {
                  const b = budgetPar(d.budget_id)
                  const t = b ? tauxBudget(b) : 0
                  return (
                    <tr key={d.id} className="cliquable" onClick={() => setOuverte(d.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOuverte(d.id)}>
                      <td className="reference">{d.reference}</td>
                      <td>
                        {libelleDed(d)}
                        <div className="sous-ligne">{nomDepartement(d.departement)}</div>
                      </td>
                      <td className="droite nombre">{ariary(montantDed(d))}</td>
                      <td>{d.categorie}</td>
                      <td>
                        {b?.nom}
                        <div className="sous-ligne">{periodeCourte(b?.periode)}</div>
                      </td>
                      <td>{b && <Jauge taux={t} legende={<span>{pourcent(t)} de {ariary(b.montant)}</span>} />}</td>
                      <td>
                        <PastilleStatut d={d} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>

      {dedOuverte && (
        <Fenetre titre="Détail de la DED" large onFermer={() => setOuverte(null)}>
          <FicheDed d={dedOuverte} />
        </Fenetre>
      )}
    </>
  )
}

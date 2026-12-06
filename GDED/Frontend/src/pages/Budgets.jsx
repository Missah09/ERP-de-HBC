import { useState } from 'react'
import { CATEGORIES, DEPARTEMENTS, ROLES, SEUIL_ALERTE } from '../donnees/references.js'
import {
  ErreurValidation,
  aLeRole,
  budgets as tousLesBudgets,
  cloturerBudget,
  creerBudget,
  engageSur,
  modifierBudget,
  nbDedSur,
  nomDepartement,
  payeSur,
  supprimerBudget,
  tauxBudget,
} from '../donnees/service.js'
import { ariary, cleePeriode, lireMontant, pourcent, trimestreDe } from '../format.js'
import { Bandeau, Champ, EntetePage, Fenetre, Jauge, PastilleBudget, etatTaux, useMessage } from '../composants/Communs.jsx'
import { IconeCorbeille, IconeModifier, IconePlus } from '../composants/Icones.jsx'

const periodeLisible = (p) => String(p || '').replace(/^(\d{4})-(T\d)$/, '$2 $1')

function periodesProposees() {
  const { annee } = trimestreDe()
  const l = []
  for (const a of [annee - 1, annee, annee + 1]) for (const t of [1, 2, 3, 4]) l.push(cleePeriode({ annee: a, trimestre: t }))
  return l
}

function montantLisible(texte) {
  const v = lireMontant(texte)
  if (v === null || Number.isNaN(v)) return texte
  return Math.round(v).toLocaleString('fr-FR').replace(/ | /g, ' ')
}

// Fenêtre « Nouveau budget » / « Modifier le budget » (Comptable).
function FenetreBudget({ budget, moi, onFermer, onFait }) {
  const dejaUtilise = budget ? nbDedSur(budget.id) > 0 : false
  const [f, setF] = useState(
    budget
      ? { ...budget, montant: montantLisible(String(budget.montant)) }
      : { nom: '', departement: '', categorie: '', periode: cleePeriode(trimestreDe()), montant: '' },
  )
  const [erreurs, setErreurs] = useState({})
  const [general, setGeneral] = useState('')
  const changer = (c, v) => {
    setF((x) => ({ ...x, [c]: v }))
    setErreurs((e) => ({ ...e, [c]: undefined }))
    setGeneral('')
  }
  const enregistrer = () => {
    try {
      const b = budget ? modifierBudget(moi, budget.id, f) : creerBudget(moi, f)
      onFait(b, Boolean(budget))
    } catch (e) {
      if (e instanceof ErreurValidation) {
        setErreurs(e.champs || {})
        setGeneral(Object.keys(e.champs || {}).length ? '' : e.message)
      } else throw e
    }
  }
  return (
    <Fenetre
      titre={budget ? 'Modifier le budget' : 'Nouveau budget'}
      onFermer={onFermer}
      pied={
        <div className="actions">
          <button type="button" className="btn" onClick={onFermer}>
            Annuler
          </button>
          <button type="button" className="btn principal" onClick={enregistrer}>
            {budget ? 'Enregistrer les modifications' : 'Créer le budget'}
          </button>
        </div>
      }
    >
      {general && <Bandeau genre="rouge" titre={general} />}
      {budget && dejaUtilise && (
        <Bandeau genre="bleu">
          {nbDedSur(budget.id)} DED sont imputées sur ce budget ({ariary(engageSur(budget.id))} engagés) : le département et la catégorie ne
          peuvent plus changer, et le montant ne peut pas descendre sous le montant engagé.
        </Bandeau>
      )}
      <div className="pile">
        <Champ id="budget-nom" label="Nom du budget" erreur={erreurs.nom}>
          <input id="budget-nom" className={`saisie ${erreurs.nom ? 'erreur' : ''}`} value={f.nom} onChange={(e) => changer('nom', e.target.value)} placeholder="Ex. Budget Carburant" />
        </Champ>
        <div className="grille-2">
          <Champ id="budget-dep" label="Département" erreur={erreurs.departement}>
            <select id="budget-dep" className={`liste ${erreurs.departement ? 'erreur' : ''}`} value={f.departement} disabled={dejaUtilise} onChange={(e) => changer('departement', e.target.value)}>
              <option value="">— Choisir —</option>
              {DEPARTEMENTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.nom}
                </option>
              ))}
            </select>
          </Champ>
          <Champ id="budget-cat" label="Catégorie" erreur={erreurs.categorie}>
            <select id="budget-cat" className={`liste ${erreurs.categorie ? 'erreur' : ''}`} value={f.categorie} disabled={dejaUtilise} onChange={(e) => changer('categorie', e.target.value)}>
              <option value="">— Choisir —</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Champ>
        </div>
        <div className="grille-2">
          <Champ id="budget-periode" label="Période" erreur={erreurs.periode}>
            <select id="budget-periode" className="liste" value={f.periode} onChange={(e) => changer('periode', e.target.value)}>
              {periodesProposees().map((p) => (
                <option key={p} value={p}>
                  {periodeLisible(p)}
                </option>
              ))}
            </select>
          </Champ>
          <Champ id="budget-montant" label="Montant alloué (Ar)" erreur={erreurs.montant}>
            <input
              id="budget-montant"
              className={`saisie nombre ${erreurs.montant ? 'erreur' : ''}`}
              inputMode="numeric"
              value={f.montant}
              onChange={(e) => changer('montant', e.target.value)}
              onBlur={(e) => changer('montant', montantLisible(e.target.value))}
              style={{ textAlign: 'right' }}
            />
          </Champ>
        </div>
      </div>
    </Fenetre>
  )
}

export default function Budgets({ moi, montrerMenu }) {
  const comptable = aLeRole(moi, ROLES.COMPTABLE)
  const [departement, setDepartement] = useState('')
  const [periode, setPeriode] = useState(cleePeriode(trimestreDe()))
  const [fenetre, setFenetre] = useState(null) // { budget } ou { nouveau: true }
  const [aSupprimer, setASupprimer] = useState(null)
  const [message, setMessage] = useMessage()

  const tous = tousLesBudgets()
  const periodes = [...new Set([cleePeriode(trimestreDe()), ...tous.map((b) => b.periode)])].sort().reverse()
  const liste = tous
    .filter((b) => b.periode === periode && (!departement || b.departement === departement))
    .map((b) => ({ ...b, engage: engageSur(b.id), paye: payeSur(b.id), taux: tauxBudget(b) }))
    .sort((a, b) => Number(a.cloture) - Number(b.cloture) || b.taux - a.taux)
  const actifs = liste.filter((b) => !b.cloture)

  const alloue = actifs.reduce((t, b) => t + b.montant, 0)
  const engage = actifs.reduce((t, b) => t + b.engage, 0)
  const paye = actifs.reduce((t, b) => t + b.paye, 0)
  const enAlerte = actifs.filter((b) => b.taux >= SEUIL_ALERTE)

  const parDepartement = DEPARTEMENTS.map((d) => {
    const l = actifs.filter((b) => b.departement === d.code)
    const a = l.reduce((t, b) => t + b.montant, 0)
    const e = l.reduce((t, b) => t + b.engage, 0)
    return { ...d, alloue: a, engage: e, taux: a ? (e / a) * 100 : 0, nb: l.length }
  }).filter((d) => d.nb > 0)

  const supprimer = () => {
    try {
      supprimerBudget(moi, aSupprimer.id)
      setMessage({ genre: 'bleu', titre: `Budget « ${aSupprimer.nom} » supprimé` })
    } catch (e) {
      if (e instanceof ErreurValidation) setMessage({ genre: 'rouge', titre: e.message })
      else throw e
    }
    setASupprimer(null)
  }

  return (
    <>
      <EntetePage
        titre="Suivi des budgets"
        montrerMenu={montrerMenu}
        actions={
          <>
            <label className="filtre">
              <span>Département</span>
              <select value={departement} onChange={(e) => setDepartement(e.target.value)}>
                <option value="">Tous</option>
                {DEPARTEMENTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.nom}
                  </option>
                ))}
              </select>
            </label>
            <label className="filtre">
              <span>Période</span>
              <select value={periode} onChange={(e) => setPeriode(e.target.value)}>
                {periodes.map((p) => (
                  <option key={p} value={p}>
                    {periodeLisible(p)}
                  </option>
                ))}
              </select>
            </label>
            {comptable && (
              <button type="button" className="btn principal" onClick={() => setFenetre({ nouveau: true })}>
                <IconePlus /> Nouveau budget
              </button>
            )}
          </>
        }
      />
      {message && (
        <Bandeau genre={message.genre} titre={message.titre} onFermer={() => setMessage(null)}>
          {message.texte}
        </Bandeau>
      )}

      <div className="indicateurs">
        <div className="indicateur">
          <div className="titre">Budget total alloué</div>
          <div className="valeur">{ariary(alloue)}</div>
          <div className="detail">
            {actifs.length} budget{actifs.length > 1 ? 's' : ''} ouvert{actifs.length > 1 ? 's' : ''} · {periodeLisible(periode)}
          </div>
        </div>
        <div className="indicateur">
          <div className="titre">Total engagé</div>
          <div className="valeur">{ariary(engage)}</div>
          <div className="detail">
            {alloue ? pourcent((engage / alloue) * 100) : '0 %'} du budget alloué · {ariary(paye)} déjà payés
          </div>
        </div>
        <div className="indicateur">
          <div className="titre">Reste disponible</div>
          <div className="valeur">{ariary(alloue - engage)}</div>
          <div className="detail">{departement ? nomDepartement(departement) : 'tous départements confondus'}</div>
        </div>
        <div className={`indicateur ${enAlerte.length ? 'alerte' : ''}`}>
          <div className="titre">Budgets en alerte</div>
          <div className="valeur">{enAlerte.length}</div>
          <div className="detail">consommation ≥ {SEUIL_ALERTE} %</div>
        </div>
      </div>

      <div className="deux-colonnes zone" style={{ gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)' }}>
        <section className="carte etire">
          <h2 className="carte-titre">
            Consommation par budget
            <span className="aide">engagé = DED validées par le Valideur N2</span>
          </h2>
          <div className="defile">
          {liste.length === 0 ? (
            <p className="vide">
              Aucun budget pour {periodeLisible(periode)}
              {departement ? ` (${nomDepartement(departement)})` : ''}.{comptable ? ' Créez-en un avec « Nouveau budget ».' : ''}
            </p>
          ) : (
            liste.map((b) => (
              <div className="ligne-budget" key={b.id} style={b.cloture ? { opacity: 0.65 } : undefined}>
                <div className="haut">
                  <span>
                    <span className="nom">{b.nom}</span>
                    <span className="sous-ligne">
                      {' '}
                      · {nomDepartement(b.departement)} · {b.categorie}
                    </span>
                  </span>
                  <span className="nombre" style={{ fontWeight: 600 }}>
                    {ariary(b.engage)} / {ariary(b.montant)}
                  </span>
                </div>
                <Jauge taux={b.taux} />
                <div className="bas">
                  <span className="sous-ligne">
                    <strong style={{ color: 'var(--anthracite)' }}>{pourcent(b.taux)}</strong> ·{' '}
                    {b.montant - b.engage >= 0 ? `${ariary(b.montant - b.engage)} restants` : `dépassé de ${ariary(b.engage - b.montant)}`}
                  </span>
                  <span className="boutons">
                    <PastilleBudget taux={b.taux} cloture={b.cloture} />
                    {comptable && (
                      <>
                        <button type="button" className="btn petit" onClick={() => setFenetre({ budget: b })} aria-label={`Modifier ${b.nom}`}>
                          <IconeModifier /> Modifier
                        </button>
                        {nbDedSur(b.id) === 0 ? (
                          <button type="button" className="btn petit danger" onClick={() => setASupprimer(b)} aria-label={`Supprimer ${b.nom}`}>
                            <IconeCorbeille /> Supprimer
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn petit"
                            onClick={() => {
                              cloturerBudget(moi, b.id, !b.cloture)
                              setMessage({
                                genre: 'bleu',
                                titre: b.cloture ? `Budget « ${b.nom} » rouvert` : `Budget « ${b.nom} » clôturé`,
                                texte: b.cloture ? 'Il est de nouveau proposé au Comptable.' : 'Il n’est plus proposé pour les nouvelles DED. Ses chiffres restent visibles.',
                              })
                            }}
                          >
                            {b.cloture ? 'Rouvrir' : 'Clôturer'}
                          </button>
                        )}
                      </>
                    )}
                  </span>
                </div>
              </div>
            ))
          )}
          </div>
        </section>

        <div className="colonne">
          <section className="carte etire">
            <h2 className="carte-titre">Budgets à surveiller</h2>
            <div className="defile">
            {enAlerte.length === 0 ? (
              <p className="vide">Aucun budget au-dessus de {SEUIL_ALERTE} %.</p>
            ) : (
              <ul className="liste-simple">
                {enAlerte.map((b) => (
                  <li key={b.id}>
                    <span>
                      <span className="puce" style={{ background: etatTaux(b.taux) === 'depasse' ? 'var(--rouge)' : 'var(--orange-barre)' }} />
                      <strong>{b.nom}</strong>
                      <div className="sous-ligne" style={{ marginLeft: 18 }}>
                        {nomDepartement(b.departement)} ·{' '}
                        {b.montant - b.engage >= 0 ? `${ariary(b.montant - b.engage)} restants` : `dépassé de ${ariary(b.engage - b.montant)}`}
                      </div>
                    </span>
                    <strong className="nombre" style={{ color: etatTaux(b.taux) === 'depasse' ? 'var(--rouge)' : 'var(--orange)' }}>
                      {pourcent(b.taux)}
                    </strong>
                  </li>
                ))}
              </ul>
            )}
            </div>
          </section>

          <section className="carte etire">
            <h2 className="carte-titre">Consommation par département</h2>
            <div className="defile">
            {parDepartement.length === 0 ? (
              <p className="vide">Aucun budget sur cette période.</p>
            ) : (
              parDepartement.map((d) => (
                <div className="ligne-budget" key={d.code}>
                  <div className="haut">
                    <span className="nom">{d.nom}</span>
                    <span className="nombre sous-ligne">
                      {ariary(d.engage)} / {ariary(d.alloue)} · <strong style={{ color: 'var(--anthracite)' }}>{pourcent(d.taux)}</strong>
                    </span>
                  </div>
                  <Jauge taux={d.taux} />
                </div>
              ))
            )}
            </div>
          </section>
        </div>
      </div>

      {fenetre && (
        <FenetreBudget
          budget={fenetre.budget}
          moi={moi}
          onFermer={() => setFenetre(null)}
          onFait={(b, modif) => {
            setFenetre(null)
            if (b.periode !== periode) setPeriode(b.periode)
            setMessage({ genre: 'vert', titre: modif ? `Budget « ${b.nom} » modifié` : `Budget « ${b.nom} » créé`, texte: modif ? '' : 'Le Comptable peut maintenant y imputer des DED.' })
          }}
        />
      )}
      {aSupprimer && (
        <Fenetre
          titre="Supprimer le budget ?"
          onFermer={() => setASupprimer(null)}
          pied={
            <div className="actions">
              <button type="button" className="btn" onClick={() => setASupprimer(null)}>
                Annuler
              </button>
              <button type="button" className="btn danger plein" onClick={supprimer}>
                <IconeCorbeille /> Oui, supprimer
              </button>
            </div>
          }
        >
          <p style={{ margin: 0 }}>
            Le budget <strong>{aSupprimer.nom}</strong> ({nomDepartement(aSupprimer.departement)}, {periodeLisible(aSupprimer.periode)},{' '}
            {ariary(aSupprimer.montant)}) sera supprimé définitivement. Aucune DED n’y est imputée.
          </p>
        </Fenetre>
      )}
    </>
  )
}

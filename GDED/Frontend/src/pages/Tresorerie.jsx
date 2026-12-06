import { useState } from 'react'
import { BANQUES, MODES, OPERATEURS, nomMode } from '../donnees/references.js'
import { ErreurValidation, aPayer, montantDed, payees, payer, resumePaiement } from '../donnees/service.js'
import { MOIS, ariary, aujourdhuiISO, chiffres, date, telephone } from '../format.js'
import { Bandeau, Champ, EntetePage, Fenetre, useMessage } from '../composants/Communs.jsx'
import FicheDed from '../composants/FicheDed.jsx'
import { IconeBanque, IconeCash, IconeCheque, IconeMobile } from '../composants/Icones.jsx'

const ICONES = { CASH: IconeCash, VIREMENT: IconeBanque, CHEQUE: IconeCheque, MOBILE: IconeMobile }

const LIBELLE_REFERENCE = {
  CASH: 'N° de reçu',
  VIREMENT: 'N° du virement',
  CHEQUE: 'N° du chèque',
  MOBILE: 'N° de la transaction Mobile Money',
}

function detailBeneficiaire(d) {
  const p = d.paiement
  const morceaux = [d.beneficiaire.nom]
  if (p.mode === 'VIREMENT') morceaux.push([p.banque, p.compte].filter(Boolean).join(' '))
  if (p.mode === 'CHEQUE') morceaux.push(`Chèque${p.cheque ? ' n° ' + p.cheque : ''}${p.banque ? ' – ' + p.banque : ''}`)
  if (p.mode === 'MOBILE') morceaux.push(`${p.operateur} ${telephone(p.numero)}`, p.frais === 'AVEC' ? 'avec frais' : 'sans frais')
  if (p.mode === 'CASH') morceaux.push(telephone(d.beneficiaire.telephone))
  return morceaux.filter(Boolean).join(' · ')
}

// Fenêtre « Payer » : date, référence selon le moyen, observation. Le moyen peut changer selon la disponibilité.
function FenetrePaiement({ d, moi, onFermer, onPaye }) {
  const p = d.paiement
  const [f, setF] = useState({
    date: aujourdhuiISO(),
    mode: p.mode,
    reference: p.mode === 'CHEQUE' ? p.cheque || '' : '',
    banque: p.banque || '',
    compte: p.compte || '',
    operateur: p.operateur || '',
    numero: telephone(p.numero || (p.mode === 'MOBILE' ? '' : d.beneficiaire.telephone)),
    frais: p.frais || 'SANS',
    observation: '',
  })
  const [erreurs, setErreurs] = useState({})
  const [general, setGeneral] = useState('')

  const changer = (champ, valeur) => {
    setF((x) => ({ ...x, [champ]: valeur }))
    setErreurs((e) => ({ ...e, [champ]: undefined }))
  }

  const confirmer = () => {
    try {
      const fait = payer(moi, d.id, f)
      onPaye(fait)
    } catch (e) {
      if (e instanceof ErreurValidation) {
        setErreurs(e.champs || {})
        setGeneral(Object.keys(e.champs || {}).length ? '' : e.message)
      } else throw e
    }
  }

  const changeMode = f.mode !== p.mode

  return (
    <Fenetre
      titre={`Payer la DED ${d.reference}`}
      onFermer={onFermer}
      pied={
        <div className="actions">
          <button type="button" className="btn" onClick={onFermer}>
            Annuler
          </button>
          <button type="button" className="btn principal" onClick={confirmer}>
            Confirmer le paiement
          </button>
        </div>
      }
    >
      <div className="recap">
        <div>
          <div style={{ fontWeight: 700 }}>{d.beneficiaire.nom}</div>
          <div className="sous-ligne">Prévu : {resumePaiement(p)}</div>
        </div>
        <div className="montant">{ariary(montantDed(d))}</div>
      </div>
      {general && <Bandeau genre="rouge" titre={general} />}
      <div className="pile">
        <div className="grille-2">
          <Champ id="pay-date" label="Date du paiement" erreur={erreurs.date}>
            <input id="pay-date" type="date" className={`saisie ${erreurs.date ? 'erreur' : ''}`} value={f.date} max={aujourdhuiISO()} onChange={(e) => changer('date', e.target.value)} />
          </Champ>
          <Champ id="pay-mode" label="Payé par" erreur={erreurs.mode} aide={changeMode ? `Différent du moyen prévu (${nomMode(p.mode)}) : ce sera noté.` : null}>
            <select id="pay-mode" className="liste" value={f.mode} onChange={(e) => changer('mode', e.target.value)}>
              {MODES.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.nom}
                </option>
              ))}
            </select>
          </Champ>
        </div>

        {f.mode === 'VIREMENT' && (
          <div className="grille-2">
            <Champ id="pay-banque" label="Banque">
              <select id="pay-banque" className="liste" value={f.banque} onChange={(e) => changer('banque', e.target.value)}>
                <option value="">—</option>
                {BANQUES.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </Champ>
            <Champ id="pay-compte" label="N° de compte du bénéficiaire" erreur={erreurs.compte}>
              <input id="pay-compte" className={`saisie nombre ${erreurs.compte ? 'erreur' : ''}`} value={f.compte} onChange={(e) => changer('compte', e.target.value)} />
            </Champ>
          </div>
        )}
        {f.mode === 'CHEQUE' && (
          <Champ id="pay-banque-cheque" label="Banque">
            <select id="pay-banque-cheque" className="liste" value={f.banque} onChange={(e) => changer('banque', e.target.value)}>
              <option value="">—</option>
              {BANQUES.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </Champ>
        )}
        {f.mode === 'MOBILE' && (
          <>
            <div className="grille-2">
              <Champ id="pay-operateur" label="Opérateur">
                <select id="pay-operateur" className="liste" value={f.operateur} onChange={(e) => changer('operateur', e.target.value)}>
                  <option value="">—</option>
                  {OPERATEURS.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </Champ>
              <Champ id="pay-numero" label="N° Mobile Money" erreur={erreurs.numero}>
                <input
                  id="pay-numero"
                  className={`saisie nombre ${erreurs.numero ? 'erreur' : ''}`}
                  value={f.numero}
                  inputMode="tel"
                  onChange={(e) => changer('numero', e.target.value)}
                  onBlur={(e) => chiffres(e.target.value).length === 10 && changer('numero', telephone(e.target.value))}
                />
              </Champ>
            </div>
            <Champ label="Frais de retrait">
              <div className="pilules" role="group" aria-label="Frais de retrait">
                <button type="button" className="pilule" aria-pressed={f.frais === 'SANS'} onClick={() => changer('frais', 'SANS')}>
                  Sans frais
                </button>
                <button type="button" className="pilule" aria-pressed={f.frais === 'AVEC'} onClick={() => changer('frais', 'AVEC')}>
                  Avec frais de retrait
                </button>
              </div>
            </Champ>
          </>
        )}

        <Champ id="pay-ref" label={LIBELLE_REFERENCE[f.mode]} facultatif={f.mode === 'CASH'} erreur={erreurs.reference}>
          <input id="pay-ref" className={`saisie nombre ${erreurs.reference ? 'erreur' : ''}`} value={f.reference} onChange={(e) => changer('reference', e.target.value)} autoComplete="off" />
        </Champ>
        <Champ id="pay-obs" label="Observation" facultatif>
          <textarea id="pay-obs" className="saisie" value={f.observation} maxLength={300} onChange={(e) => changer('observation', e.target.value)} />
        </Champ>
      </div>
    </Fenetre>
  )
}

export default function Tresorerie({ moi, montrerMenu }) {
  const maintenant = new Date()
  const [mois, setMois] = useState(`${maintenant.getFullYear()}-${String(maintenant.getMonth() + 1).padStart(2, '0')}`)
  const [aRegler, setARegler] = useState(null)
  const [ouverte, setOuverte] = useState(null)
  const [message, setMessage] = useMessage()

  const liste = aPayer()
  const faites = payees().filter((d) => (d.paiement_effectue?.date || '').startsWith(mois))
  const totalAPayer = liste.reduce((t, d) => t + montantDed(d), 0)

  // Les 12 derniers mois, pour la liste « Payés en ».
  const choixMois = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(maintenant.getFullYear(), maintenant.getMonth() - i, 1)
    return { valeur: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, libelle: `${MOIS[d.getMonth()]} ${d.getFullYear()}` }
  })
  const libelleMois = choixMois.find((m) => m.valeur === mois)?.libelle.toLowerCase()

  const dedOuverte = ouverte ? [...liste, ...payees()].find((d) => d.id === ouverte) : null

  return (
    <>
      <EntetePage
        titre="État à payer"
        montrerMenu={montrerMenu}
        actions={
          <label className="filtre">
            <span>Payés en</span>
            <select value={mois} onChange={(e) => setMois(e.target.value)}>
              {choixMois.map((m) => (
                <option key={m.valeur} value={m.valeur}>
                  {m.libelle}
                </option>
              ))}
            </select>
          </label>
        }
      />
      {message && (
        <Bandeau genre={message.genre} titre={message.titre} onFermer={() => setMessage(null)}>
          {message.texte}
        </Bandeau>
      )}

      <div className="indicateurs">
        <div className="indicateur">
          <div className="titre">Total à payer</div>
          <div className="valeur">{ariary(totalAPayer)}</div>
          <div className="detail">
            {liste.length} DED en attente de paiement
          </div>
        </div>
        {MODES.map((m) => {
          const l = liste.filter((d) => d.paiement.mode === m.code)
          return (
            <div className="indicateur" key={m.code}>
              <div className="titre">{m.nom}</div>
              <div className="valeur">{ariary(l.reduce((t, d) => t + montantDed(d), 0))}</div>
              <div className="detail">{l.length} DED</div>
            </div>
          )
        })}
      </div>

      <div className="grille-modes zone">
        {MODES.map((m) => {
          const Icone = ICONES[m.code]
          const l = liste.filter((d) => d.paiement.mode === m.code)
          const p = faites.filter((d) => d.paiement_effectue.mode === m.code)
          return (
            <section className="carte etire" key={m.code}>
              <h2 className="carte-titre">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <span className="icone-mode">
                    <Icone />
                  </span>
                  {m.nom}
                </span>
                <span className="aide">
                  {l.length} à payer · {p.length} payé{p.length > 1 ? 's' : ''}
                </span>
              </h2>

              <div className="defile">
              <h3 className="petit-titre" style={{ marginTop: 0 }}>À PAYER</h3>
              {l.length === 0 ? (
                <p className="vide">Rien à payer en {m.nom}.</p>
              ) : (
                <>
                  {l.map((d) => (
                    <div className="ligne-paiement" key={d.id}>
                      <div className="texte">
                        <button type="button" className="btn-lien reference" style={{ padding: 0, minHeight: 0 }} onClick={() => setOuverte(d.id)}>
                          {d.reference}
                        </button>
                        <div className="sous-ligne">{detailBeneficiaire(d)}</div>
                      </div>
                      <span className="montant">{ariary(montantDed(d))}</span>
                      <button type="button" className="btn petit principal" onClick={() => setARegler(d.id)}>
                        Payer
                      </button>
                    </div>
                  ))}
                  <div className="sous-total">
                    <span>Sous-total (à payer)</span>
                    <span className="nombre">{ariary(l.reduce((t, d) => t + montantDed(d), 0))}</span>
                  </div>
                </>
              )}

              <h3 className="petit-titre">PAYÉS EN {libelleMois?.toUpperCase()}</h3>
              {p.length === 0 ? (
                <p className="vide">Aucun paiement {m.nom} en {libelleMois}.</p>
              ) : (
                p.map((d) => (
                  <div className="ligne-paiement" key={d.id}>
                    <div className="texte">
                      <button type="button" className="btn-lien reference" style={{ padding: 0, minHeight: 0, color: 'var(--gris-texte)' }} onClick={() => setOuverte(d.id)}>
                        {d.reference}
                      </button>
                      <div className="sous-ligne">
                        {d.beneficiaire.nom} · payé le {date(d.paiement_effectue.date)}
                        {d.paiement_effectue.reference ? ` · réf. ${d.paiement_effectue.reference}` : ''}
                        {d.paiement_effectue.mode !== d.paiement.mode ? ` · prévu en ${nomMode(d.paiement.mode)}` : ''}
                      </div>
                    </div>
                    <span className="montant" style={{ color: 'var(--gris-texte)' }}>
                      {ariary(montantDed(d))}
                    </span>
                    <span className="pastille vert">Payée</span>
                  </div>
                ))
              )}
              </div>
            </section>
          )
        })}
      </div>

      {aRegler && liste.some((d) => d.id === aRegler) && (
        <FenetrePaiement
          d={liste.find((d) => d.id === aRegler)}
          moi={moi}
          onFermer={() => setARegler(null)}
          onPaye={(d) => {
            setARegler(null)
            setMessage({ genre: 'vert', titre: `DED ${d.reference} payée`, texte: `${ariary(montantDed(d))} à ${d.beneficiaire.nom}, le ${date(d.paiement_effectue.date)}.` })
          }}
        />
      )}
      {dedOuverte && (
        <Fenetre titre="Détail de la DED" large onFermer={() => setOuverte(null)}>
          <FicheDed d={dedOuverte} />
        </Fenetre>
      )}
    </>
  )
}

import { useEffect, useState } from 'react'
import { ErreurValidation, dedPar, montantDed } from '../donnees/service.js'
import { ariary } from '../format.js'
import { Bandeau, Champ, EntetePage, PastilleStatut } from './Communs.jsx'
import { IconeCoche } from './Icones.jsx'

// Écran commun au Valideur N1 et au Valideur N2 : file d'attente, déjà traités, détail avec décision.
// Pas de « Valider tout » : chaque DED est ouverte avant d'être validée.
export default function EcranValidation({
  titre,
  sousTitre,
  montrerMenu,
  file,
  traitees,
  sousLigne,
  Detail,
  valider,
  refuser,
  apresValidation,
  libelleValider = () => 'Valider',
  blocage = () => '',
  videFile,
}) {
  const [choisie, setChoisie] = useState(file[0]?.id || null)
  const [commentaire, setCommentaire] = useState('')
  const [erreur, setErreur] = useState('')
  const [resultat, setResultat] = useState(null)

  // Si rien n'est choisi (ou si la DED choisie a disparu), on ouvre la première de la file.
  useEffect(() => {
    if (!choisie || !dedPar(choisie)) setChoisie(file[0]?.id || null)
  }, [file.length, choisie])

  const d = choisie ? dedPar(choisie) : null
  const enAttente = d && file.some((x) => x.id === d.id)

  const ouvrir = (id) => {
    setChoisie(id)
    setCommentaire('')
    setErreur('')
    setResultat(null)
  }

  const decider = (action) => {
    setErreur('')
    try {
      if (action === 'valider') {
        valider(d.id, commentaire)
        setResultat({ genre: 'vert', titre: `DED ${d.reference} validée`, texte: apresValidation })
      } else {
        if (!commentaire.trim()) {
          setErreur('Indiquez le motif du refus : il sera montré au saisisseur.')
          document.getElementById('commentaire-decision')?.focus()
          return
        }
        refuser(d.id, commentaire)
        setResultat({ genre: 'rouge', titre: `DED ${d.reference} refusée`, texte: 'Le saisisseur voit le refus et son motif dans « Mes demandes ».' })
      }
      setCommentaire('')
    } catch (e) {
      if (e instanceof ErreurValidation) setErreur(e.champs?.motif || e.message)
      else throw e
    }
  }

  const suivante = file.find((x) => x.id !== d?.id)
  const motifBlocage = d && enAttente ? blocage(d) : ''

  return (
    <>
      <EntetePage titre={titre} sousTitre={sousTitre} montrerMenu={montrerMenu} />
      <div className="colonnes-file zone">
        <div className="colonne">
          <section className="carte etire">
            <h2 className="carte-titre">
              File d'attente
              <span className="pastille bleu">{file.length}</span>
            </h2>
            <div className="defile">
            {file.length === 0 ? (
              <p className="vide">{videFile || 'Aucune DED en attente. Les nouvelles DED apparaîtront ici automatiquement.'}</p>
            ) : (
              <ul className="file">
                {file.map((x) => (
                  <li key={x.id}>
                    <button type="button" className="file-element" aria-current={x.id === choisie} onClick={() => ouvrir(x.id)}>
                      <span className="texte">
                        <span className="reference">{x.reference}</span>
                        <span className="sous-ligne" style={{ display: 'block' }}>
                          {sousLigne(x)}
                        </span>
                      </span>
                      <span className="montant">{ariary(montantDed(x))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            </div>
          </section>

          <section className="carte etire">
            <h2 className="carte-titre">Déjà traitées</h2>
            <div className="defile">
            {traitees.length === 0 ? (
              <p className="vide">Aucune DED traitée pour l’instant.</p>
            ) : (
              <ul className="file">
                {traitees.slice(0, 60).map((x) => (
                  <li key={x.id}>
                    <button type="button" className="file-element" aria-current={x.id === choisie} onClick={() => ouvrir(x.id)}>
                      <span className="texte">
                        <span className="reference">{x.reference}</span>
                        <span className="sous-ligne" style={{ display: 'block' }}>
                          {sousLigne(x)}
                        </span>
                      </span>
                      <PastilleStatut d={x} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            </div>
          </section>
        </div>

        <section className="carte etire" aria-live="polite">
          {resultat && (
            <Bandeau genre={resultat.genre} titre={resultat.titre}>
              {resultat.texte}
              {suivante && (
                <div style={{ marginTop: 10 }}>
                  <button type="button" className="btn petit principal" onClick={() => ouvrir(suivante.id)}>
                    DED suivante : {suivante.reference}
                  </button>
                </div>
              )}
            </Bandeau>
          )}
          {!d ? (
            <p className="vide">Choisissez une DED dans la file d’attente pour voir son détail.</p>
          ) : (
            <>
              <div className="defile">
                <Detail d={d} />
                {enAttente && motifBlocage && (
                  <div style={{ marginTop: 14 }}>
                    <Bandeau genre="rouge" titre="Validation impossible">
                      {motifBlocage}
                    </Bandeau>
                  </div>
                )}
              </div>
              {enAttente && (
                <div className="pied-carte">
                  <Champ id="commentaire-decision" label="Commentaire" aide="Facultatif pour valider, obligatoire pour refuser." erreur={erreur}>
                    <textarea
                      id="commentaire-decision"
                      className={`saisie ${erreur ? 'erreur' : ''}`}
                      value={commentaire}
                      maxLength={300}
                      onChange={(e) => {
                        setCommentaire(e.target.value)
                        setErreur('')
                      }}
                      placeholder="Pour justifier la décision…"
                    />
                  </Champ>
                  <div className="actions etirees" style={{ marginTop: 12 }}>
                    <button type="button" className="btn danger grand" onClick={() => decider('refuser')}>
                      Refuser
                    </button>
                    <button type="button" className="btn principal grand" onClick={() => decider('valider')} disabled={Boolean(motifBlocage)}>
                      <IconeCoche /> {libelleValider(d)}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  )
}

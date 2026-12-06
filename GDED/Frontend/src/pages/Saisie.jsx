import { useMemo, useState } from 'react'
import { BANQUES, DEPARTEMENTS, MODES, OPERATEURS, ROLES, STATUTS as S } from '../donnees/references.js'
import {
  ErreurValidation,
  beneficiaires,
  enregistrerBrouillon,
  envoyerDed,
  mesDemandes,
  montantDed,
  nomDepartement,
  supprimerBrouillon,
  verifierEnvoi,
} from '../donnees/service.js'
import { ariary, chiffres, date, lireMontant, lireQuantite, telephone } from '../format.js'
import { Bandeau, Champ, EntetePage, Fenetre, OuEnEst, useMessage } from '../composants/Communs.jsx'
import FicheDed from '../composants/FicheDed.jsx'
import { IconeCorbeille, IconeEnvoyer, IconePlus } from '../composants/Icones.jsx'

const ligneVide = () => ({ libelle: '', qte: '', pu: '' })

function formulaireVide(moi) {
  return {
    departement: moi.roles.includes(ROLES.ADMIN) ? '' : moi.departement,
    beneficiaire_nom: '',
    beneficiaire_telephone: '',
    mode: '',
    banque: '',
    compte: '',
    operateur: '',
    numero: '',
    frais: 'SANS',
    cheque: '',
    lignes: [ligneVide()],
  }
}

function formulaireDepuis(d) {
  const p = d.paiement || {}
  return {
    departement: d.departement,
    beneficiaire_nom: d.beneficiaire?.nom || '',
    beneficiaire_telephone: telephone(d.beneficiaire?.telephone || ''),
    mode: p.mode || '',
    banque: p.banque || '',
    compte: p.compte || '',
    operateur: p.operateur || '',
    numero: telephone(p.numero || ''),
    frais: p.frais || 'SANS',
    cheque: p.cheque || '',
    lignes: d.lignes.length ? d.lignes.map((l) => ({ libelle: l.libelle, qte: l.qte ?? '', pu: l.pu ?? '' })) : [ligneVide()],
  }
}

// Affiche « 45 000 » pendant la saisie d'un prix.
function montantLisible(texte) {
  const v = lireMontant(texte)
  if (v === null || Number.isNaN(v)) return texte
  return Math.round(v).toLocaleString('fr-FR').replace(/ | /g, ' ')
}

export default function Saisie({ moi, montrerMenu }) {
  const [f, setF] = useState(() => formulaireVide(moi))
  const [brouillonId, setBrouillonId] = useState(null)
  const [erreurs, setErreurs] = useState({})
  const [modifie, setModifie] = useState(false)
  const [confirmer, setConfirmer] = useState(false)
  const [ouverte, setOuverte] = useState(null)
  const [message, setMessage] = useMessage()

  const demandes = mesDemandes(moi)
  const connus = beneficiaires()
  const admin = moi.roles.includes(ROLES.ADMIN)

  const total = useMemo(
    () =>
      f.lignes.reduce((t, l) => {
        const q = lireQuantite(l.qte)
        const p = lireMontant(l.pu)
        return t + (q > 0 && p > 0 ? q * p : 0)
      }, 0),
    [f.lignes],
  )

  const changer = (champ, valeur) => {
    setF((x) => ({ ...x, [champ]: valeur }))
    setModifie(true)
    if (erreurs[champ]) setErreurs((e) => ({ ...e, [champ]: undefined }))
  }

  const changerLigne = (i, champ, valeur) => {
    setF((x) => ({ ...x, lignes: x.lignes.map((l, k) => (k === i ? { ...l, [champ]: valeur } : l)) }))
    setModifie(true)
    if (erreurs.lignes?.[i]?.[champ])
      setErreurs((e) => {
        const lignes = [...(e.lignes || [])]
        lignes[i] = { ...lignes[i], [champ]: undefined }
        return { ...e, lignes }
      })
  }

  const ajouterLigne = () => {
    setF((x) => ({ ...x, lignes: [...x.lignes, ligneVide()] }))
    setErreurs((e) => ({ ...e, lignes_vides: undefined }))
    setTimeout(() => document.getElementById(`ligne-${f.lignes.length}-libelle`)?.focus(), 0)
  }

  const retirerLigne = (i) => {
    setF((x) => ({ ...x, lignes: x.lignes.filter((_, k) => k !== i) }))
    setErreurs((e) => ({ ...e, lignes: (e.lignes || []).filter((_, k) => k !== i) }))
    setModifie(true)
  }

  // Bénéficiaire : un numéro connu remplit le nom (le numéro ne change jamais de bénéficiaire).
  const benefConnu = connus.find((b) => b.telephone === chiffres(f.beneficiaire_telephone))
  const changerNom = (nom) => {
    const b = connus.find((x) => x.nom.toLowerCase() === nom.trim().toLowerCase())
    setF((x) => ({
      ...x,
      beneficiaire_nom: nom,
      beneficiaire_telephone: b && !chiffres(x.beneficiaire_telephone) ? telephone(b.telephone) : x.beneficiaire_telephone,
    }))
    setModifie(true)
    setErreurs((e) => ({ ...e, beneficiaire_nom: undefined }))
  }
  const changerTelephone = (t) => {
    const b = connus.find((x) => x.telephone === chiffres(t))
    setF((x) => ({ ...x, beneficiaire_telephone: t, beneficiaire_nom: b ? b.nom : x.beneficiaire_nom }))
    setModifie(true)
    setErreurs((e) => ({ ...e, beneficiaire_telephone: undefined, beneficiaire_nom: b ? undefined : e.beneficiaire_nom }))
  }

  const choisirMode = (mode) => {
    setF((x) => ({
      ...x,
      mode,
      numero: mode === 'MOBILE' && !chiffres(x.numero) ? x.beneficiaire_telephone : x.numero,
    }))
    setModifie(true)
    setErreurs((e) => ({ ...e, mode: undefined }))
  }

  const nouvelle = () => {
    if (modifie && !window.confirm('Abandonner la saisie en cours ? Ce qui n’a pas été enregistré sera perdu.')) return
    setF(formulaireVide(moi))
    setBrouillonId(null)
    setErreurs({})
    setModifie(false)
  }

  const ouvrirBrouillon = (d) => {
    if (modifie && !window.confirm('Abandonner la saisie en cours pour ouvrir ce brouillon ?')) return
    setF(formulaireDepuis(d))
    setBrouillonId(d.id)
    setErreurs({})
    setModifie(false)
    setMessage(null)
    window.scrollTo?.(0, 0)
    document.querySelector('.contenu')?.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  const brouillon = () => {
    try {
      const d = enregistrerBrouillon(moi, f, brouillonId)
      setBrouillonId(d.id)
      setModifie(false)
      setErreurs({})
      setMessage({ genre: 'vert', titre: 'Brouillon enregistré', texte: 'Vous pouvez le reprendre plus tard dans « Mes demandes ».' })
    } catch (e) {
      montrerErreur(e)
    }
  }

  const preparerEnvoi = () => {
    const champs = verifierEnvoi(moi, f)
    if (Object.keys(champs).length) {
      setErreurs(champs)
      setMessage({ genre: 'rouge', titre: 'La DED n’est pas complète', texte: 'Corrigez les champs en rouge, puis envoyez de nouveau.' })
      setTimeout(() => document.querySelector('.saisie.erreur, .liste.erreur, .pilules.erreur button')?.focus(), 0)
      return
    }
    setConfirmer(true)
  }

  const envoyer = () => {
    try {
      const d = envoyerDed(moi, f, brouillonId)
      setConfirmer(false)
      setF(formulaireVide(moi))
      setBrouillonId(null)
      setErreurs({})
      setModifie(false)
      setMessage({
        genre: 'vert',
        titre: `DED ${d.reference} envoyée`,
        texte: 'Elle est maintenant chez le Valideur N1. Suivez-la dans « Mes demandes ».',
      })
    } catch (e) {
      setConfirmer(false)
      montrerErreur(e)
    }
  }

  const supprimer = () => {
    if (!window.confirm('Supprimer ce brouillon ? Il sera effacé définitivement.')) return
    try {
      supprimerBrouillon(moi, brouillonId)
      setF(formulaireVide(moi))
      setBrouillonId(null)
      setModifie(false)
      setMessage({ genre: 'bleu', titre: 'Brouillon supprimé' })
    } catch (e) {
      montrerErreur(e)
    }
  }

  function montrerErreur(e) {
    if (e instanceof ErreurValidation) {
      setErreurs(e.champs || {})
      setMessage({ genre: 'rouge', titre: e.message })
    } else throw e
  }

  const nbLignes = f.lignes.filter((l) => l.libelle || l.qte || l.pu).length
  const brouillonOuvert = brouillonId ? demandes.find((d) => d.id === brouillonId) : null

  return (
    <>
      <EntetePage titre="Nouvelle demande d'engagement de dépenses" montrerMenu={montrerMenu} />

      {message && (
        <Bandeau genre={message.genre} titre={message.titre} onFermer={() => setMessage(null)}>
          {message.texte}
        </Bandeau>
      )}

      <div className="deux-colonnes saisie-page zone">
        <div className="colonne">
          {brouillonOuvert && (
            <div className="etat-brouillon">
              <span>Brouillon du {date(brouillonOuvert.cree_le)} : vous le modifiez.</span>
              <span style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn petit danger" onClick={supprimer}>
                  Supprimer le brouillon
                </button>
                <button type="button" className="btn petit" onClick={nouvelle}>
                  Nouvelle DED
                </button>
              </span>
            </div>
          )}

          <section className="carte reduit">
            <h2 className="carte-titre">Informations générales</h2>
            <div className="pile defile">
              <Champ id="departement" label="Département" erreur={erreurs.departement}>
                {admin ? (
                  <select
                    id="departement"
                    className={`liste ${erreurs.departement ? 'erreur' : ''}`}
                    value={f.departement}
                    onChange={(e) => changer('departement', e.target.value)}
                  >
                    <option value="">— Choisir le département —</option>
                    {DEPARTEMENTS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.nom}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="departement-fixe" id="departement">
                    {nomDepartement(f.departement)}
                  </div>
                )}
              </Champ>

              <div className="grille-2">
                <Champ id="benef-nom" label="Bénéficiaire" erreur={erreurs.beneficiaire_nom}>
                  <input
                    id="benef-nom"
                    className={`saisie ${erreurs.beneficiaire_nom ? 'erreur' : ''}`}
                    list="liste-beneficiaires"
                    value={f.beneficiaire_nom}
                    onChange={(e) => changerNom(e.target.value)}
                    placeholder="Personne ou fournisseur"
                    autoComplete="off"
                    readOnly={Boolean(benefConnu)}
                    title={benefConnu ? 'Bénéficiaire déjà enregistré pour ce numéro' : undefined}
                  />
                  <datalist id="liste-beneficiaires">
                    {connus.map((b) => (
                      <option key={b.telephone} value={b.nom}>
                        {telephone(b.telephone)}
                      </option>
                    ))}
                  </datalist>
                </Champ>
                <Champ
                  id="benef-tel"
                  label="Téléphone du bénéficiaire"
                  erreur={erreurs.beneficiaire_telephone}
                  aide={benefConnu ? null : 'Un numéro reste toujours lié au même bénéficiaire.'}
                >
                  <input
                    id="benef-tel"
                    className={`saisie nombre ${erreurs.beneficiaire_telephone ? 'erreur' : ''}`}
                    inputMode="tel"
                    value={f.beneficiaire_telephone}
                    onChange={(e) => changerTelephone(e.target.value)}
                    onBlur={(e) => chiffres(e.target.value).length === 10 && changer('beneficiaire_telephone', telephone(e.target.value))}
                    placeholder="034 12 345 67"
                    autoComplete="off"
                  />
                  {benefConnu && !erreurs.beneficiaire_telephone && (
                    <span className="benef-connu">✓ Bénéficiaire déjà enregistré : {benefConnu.nom}</span>
                  )}
                </Champ>
              </div>

              <Champ label="Moyen de paiement" erreur={erreurs.mode}>
                <div className={`pilules ${erreurs.mode ? 'erreur' : ''}`} role="group" aria-label="Moyen de paiement">
                  {MODES.map((m) => (
                    <button key={m.code} type="button" className="pilule" aria-pressed={f.mode === m.code} onClick={() => choisirMode(m.code)}>
                      {m.nom}
                    </button>
                  ))}
                </div>
              </Champ>

              {f.mode === 'VIREMENT' && (
                <div className="grille-2">
                  <Champ id="banque" label="Banque" erreur={erreurs.banque}>
                    <select id="banque" className={`liste ${erreurs.banque ? 'erreur' : ''}`} value={f.banque} onChange={(e) => changer('banque', e.target.value)}>
                      <option value="">— Choisir la banque —</option>
                      {BANQUES.map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </select>
                  </Champ>
                  <Champ id="compte" label="N° de compte" erreur={erreurs.compte}>
                    <input id="compte" className={`saisie nombre ${erreurs.compte ? 'erreur' : ''}`} value={f.compte} onChange={(e) => changer('compte', e.target.value)} autoComplete="off" />
                  </Champ>
                </div>
              )}

              {f.mode === 'MOBILE' && (
                <>
                  <div className="grille-2">
                    <Champ id="operateur" label="Opérateur" erreur={erreurs.operateur}>
                      <select id="operateur" className={`liste ${erreurs.operateur ? 'erreur' : ''}`} value={f.operateur} onChange={(e) => changer('operateur', e.target.value)}>
                        <option value="">— Choisir l’opérateur —</option>
                        {OPERATEURS.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    </Champ>
                    <Champ id="numero" label="N° Mobile Money" erreur={erreurs.numero}>
                      <input
                        id="numero"
                        className={`saisie nombre ${erreurs.numero ? 'erreur' : ''}`}
                        inputMode="tel"
                        value={f.numero}
                        onChange={(e) => changer('numero', e.target.value)}
                        onBlur={(e) => chiffres(e.target.value).length === 10 && changer('numero', telephone(e.target.value))}
                        placeholder="034 12 345 67"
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

              {f.mode === 'CHEQUE' && (
                <div className="grille-2">
                  <Champ id="cheque" label="N° de chèque" facultatif aide="S’il est déjà connu ; sinon le Trésorier le notera.">
                    <input id="cheque" className="saisie nombre" value={f.cheque} onChange={(e) => changer('cheque', e.target.value)} autoComplete="off" />
                  </Champ>
                  <Champ id="banque-cheque" label="Banque" facultatif>
                    <select id="banque-cheque" className="liste" value={f.banque} onChange={(e) => changer('banque', e.target.value)}>
                      <option value="">— Choisir la banque —</option>
                      {BANQUES.map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </select>
                  </Champ>
                </div>
              )}
            </div>
          </section>

          <section className="carte etire">
            <h2 className="carte-titre">
              Lignes de la demande
              <span className="pastille">
                {nbLignes} ligne{nbLignes > 1 ? 's' : ''}
              </span>
            </h2>
            <div className="defile">
            <table className="lignes-saisie">
              <colgroup>
                <col />
                <col style={{ width: 72 }} />
                <col style={{ width: 112 }} />
                <col style={{ width: 112 }} />
                <col style={{ width: 46 }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Libellé / opération</th>
                  <th scope="col" className="num">
                    Qté
                  </th>
                  <th scope="col" className="num">
                    P.U. (Ar)
                  </th>
                  <th scope="col" className="num">
                    Total (Ar)
                  </th>
                  <th scope="col">
                    <span className="sr-only">Retirer</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {f.lignes.map((l, i) => {
                  const e = erreurs.lignes?.[i] || {}
                  const q = lireQuantite(l.qte)
                  const p = lireMontant(l.pu)
                  return (
                    <tr key={i}>
                      <td>
                        <input
                          id={`ligne-${i}-libelle`}
                          className={`saisie ${e.libelle ? 'erreur' : ''}`}
                          value={l.libelle}
                          onChange={(ev) => changerLigne(i, 'libelle', ev.target.value)}
                          placeholder="Ex. Achat ciment 50 kg"
                          aria-label={`Libellé de la ligne ${i + 1}`}
                        />
                        {e.libelle && <span className="message-champ">{e.libelle}</span>}
                      </td>
                      <td>
                        <input
                          className={`saisie num nombre ${e.qte ? 'erreur' : ''}`}
                          inputMode="decimal"
                          value={l.qte}
                          onChange={(ev) => changerLigne(i, 'qte', ev.target.value)}
                          aria-label={`Quantité de la ligne ${i + 1}`}
                        />
                        {e.qte && <span className="message-champ">{e.qte}</span>}
                      </td>
                      <td>
                        <input
                          className={`saisie num nombre ${e.pu ? 'erreur' : ''}`}
                          inputMode="numeric"
                          value={l.pu}
                          onChange={(ev) => changerLigne(i, 'pu', ev.target.value)}
                          onBlur={(ev) => changerLigne(i, 'pu', montantLisible(ev.target.value))}
                          aria-label={`Prix unitaire de la ligne ${i + 1}`}
                        />
                        {e.pu && <span className="message-champ">{e.pu}</span>}
                      </td>
                      <td className="total-ligne">{q > 0 && p > 0 ? ariary(q * p).replace(' Ar', '') : '—'}</td>
                      <td>
                        {f.lignes.length > 1 && (
                          <button type="button" className="btn-icone" onClick={() => retirerLigne(i)} aria-label={`Retirer la ligne ${i + 1}`} title="Retirer cette ligne">
                            <IconeCorbeille />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <button type="button" className="btn-lien" onClick={ajouterLigne}>
              <IconePlus /> Ajouter une ligne
            </button>
            {erreurs.lignes_vides && <div className="message-champ">{erreurs.lignes_vides}</div>}
            </div>
            <div className="total" style={{ borderTop: '1px solid var(--bord)' }}>
              <span className="etiquette">Prix total de la DED</span>
              <span className="valeur">{ariary(total)}</span>
            </div>
          </section>

          <div className="actions etirees actions-saisie">
            <button type="button" className="btn grand" onClick={brouillon}>
              Enregistrer le brouillon
            </button>
            <button type="button" className="btn principal grand" onClick={preparerEnvoi}>
              <IconeEnvoyer /> Envoyer la DED
            </button>
          </div>
        </div>

        <section className="carte etire">
          <h2 className="carte-titre">
            Mes demandes
            <span className="aide">Mise à jour automatique</span>
          </h2>
          <div className="defile">
          {demandes.length === 0 ? (
            <p className="vide">Vous n’avez encore envoyé aucune DED.</p>
          ) : (
            <table className="tableau">
              <thead>
                <tr>
                  <th scope="col">Référence</th>
                  <th scope="col" className="droite">
                    Montant
                  </th>
                  <th scope="col">Où en est-elle ?</th>
                </tr>
              </thead>
              <tbody>
                {demandes.map((d) => (
                  <tr
                    key={d.id}
                    className={`cliquable ${d.id === brouillonId ? 'selection' : ''}`}
                    onClick={() => (d.statut === S.BROUILLON ? ouvrirBrouillon(d) : setOuverte(d.id))}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && (d.statut === S.BROUILLON ? ouvrirBrouillon(d) : setOuverte(d.id))}
                    title={d.statut === S.BROUILLON ? 'Reprendre ce brouillon' : 'Voir le détail'}
                  >
                    <td>
                      <span className="reference">{d.reference || 'Brouillon'}</span>
                      <div className="sous-ligne nombre">{date(d.envoye_le || d.modifie_le)}</div>
                    </td>
                    <td className="droite nombre">{ariary(montantDed(d))}</td>
                    <td>
                      <OuEnEst d={d} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          </div>
        </section>
      </div>

      {confirmer && (
        <Fenetre
          titre="Envoyer la DED ?"
          onFermer={() => setConfirmer(false)}
          pied={
            <div className="actions">
              <button type="button" className="btn" onClick={() => setConfirmer(false)}>
                Revenir à la saisie
              </button>
              <button type="button" className="btn principal" onClick={envoyer}>
                <IconeEnvoyer /> Oui, envoyer la DED
              </button>
            </div>
          }
        >
          <div className="recap">
            <div>
              <div style={{ fontWeight: 700 }}>{f.beneficiaire_nom}</div>
              <div className="sous-ligne">
                {nomDepartement(f.departement)} · {MODES.find((m) => m.code === f.mode)?.nom}
              </div>
            </div>
            <div className="montant">{ariary(total)}</div>
          </div>
          <p style={{ margin: 0 }}>
            La DED recevra son numéro et partira chez le <strong>Valideur N1</strong>. Vous ne pourrez plus la modifier ensuite.
          </p>
        </Fenetre>
      )}

      {ouverte && (
        <Fenetre titre="Détail de la DED" large onFermer={() => setOuverte(null)}>
          {(() => {
            const d = demandes.find((x) => x.id === ouverte)
            return d ? <FicheDed d={d} /> : <p>Cette DED n’existe plus.</p>
          })()}
        </Fenetre>
      )}
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { chargerSession, seConnecter, MESSAGES } from '../api.js'

// Design « PAGE DE CONNEXION » : bandeau bleu HBC à gauche (vide, voulu), formulaire à droite.
// Ajouts (absents du design, demandés par la note de départ) : œil pour afficher le mot de passe,
// « Mot de passe oublié ? … », messages d'erreur et de blocage, alerte Verr. Maj.
export default function Connexion({ avis, onConnecte }) {
  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [afficher, setAfficher] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [message, setMessage] = useState(avis)
  const [erreursChamps, setErreursChamps] = useState({})
  const [majuscules, setMajuscules] = useState(false)
  const champIdentifiant = useRef(null)
  const champMotDePasse = useRef(null)

  useEffect(() => setMessage(avis), [avis])
  useEffect(() => {
    champIdentifiant.current?.focus()
    // Pose le cookie CSRF si ce n'est pas déjà fait (ex. après une déconnexion).
    chargerSession().catch(() => {})
  }, [])

  const verifierMajuscules = (e) => {
    if (e.getModifierState) setMajuscules(e.getModifierState('CapsLock'))
  }

  const envoyer = async (e) => {
    e.preventDefault()
    if (envoi) return
    const id = identifiant.trim()
    const erreurs = {}
    if (!id) erreurs.identifiant = 'Saisissez votre identifiant.'
    if (!motDePasse) erreurs.motDePasse = 'Saisissez votre mot de passe.'
    setErreursChamps(erreurs)
    if (Object.keys(erreurs).length) {
      setMessage(null)
      ;(erreurs.identifiant ? champIdentifiant : champMotDePasse).current?.focus()
      return
    }

    setEnvoi(true)
    setMessage(null)
    try {
      await seConnecter(id, motDePasse)
      const session = await chargerSession()
      if (!session) throw new Error(MESSAGES.sessionTerminee)
      onConnecte(session)
    } catch (err) {
      setMotDePasse('')
      setMessage({ genre: err.genre === 'blocage' ? 'attention' : 'erreur', texte: err.message || MESSAGES.identifiants })
      setEnvoi(false)
      champMotDePasse.current?.focus()
    }
  }

  return (
    <main className="connexion">
      <aside className="connexion-bandeau" aria-hidden="true" />

      <section className="connexion-zone">
        <form className="connexion-formulaire" onSubmit={envoyer} noValidate>
          <h1 className="connexion-titre">CONNECTEZ - VOUS</h1>

          <div className="champ">
            <label htmlFor="identifiant">Identifiant</label>
            <input
              id="identifiant"
              ref={champIdentifiant}
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
              onKeyUp={verifierMajuscules}
              aria-invalid={Boolean(erreursChamps.identifiant)}
              aria-describedby={erreursChamps.identifiant ? 'erreur-identifiant' : undefined}
              disabled={envoi}
            />
            {erreursChamps.identifiant && (
              <p className="champ-erreur" id="erreur-identifiant">
                {erreursChamps.identifiant}
              </p>
            )}
          </div>

          <div className="champ">
            <label htmlFor="mot-de-passe">Mot de passe</label>
            <div className="champ-mot-de-passe">
              <input
                id="mot-de-passe"
                ref={champMotDePasse}
                type={afficher ? 'text' : 'password'}
                autoComplete="current-password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                onKeyUp={verifierMajuscules}
                onKeyDown={verifierMajuscules}
                aria-invalid={Boolean(erreursChamps.motDePasse)}
                aria-describedby={erreursChamps.motDePasse ? 'erreur-mdp' : undefined}
                disabled={envoi}
              />
              <button
                type="button"
                className="bouton-afficher"
                onClick={() => setAfficher((a) => !a)}
                aria-pressed={afficher}
                aria-label={afficher ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                title={afficher ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                disabled={envoi}
              >
                {afficher ? <OeilFerme /> : <OeilOuvert />}
              </button>
            </div>
            {erreursChamps.motDePasse && (
              <p className="champ-erreur" id="erreur-mdp">
                {erreursChamps.motDePasse}
              </p>
            )}
            {majuscules && <p className="champ-avertissement">Attention : la touche Verr. Maj est activée.</p>}
          </div>

          {message && (
            <div className={`avis avis-${message.genre}`} role={message.genre === 'info' ? 'status' : 'alert'}>
              {message.texte}
            </div>
          )}

          <button type="submit" className="bouton-principal" disabled={envoi}>
            {envoi ? 'Connexion…' : 'Se connecter'}
          </button>

          <p className="connexion-oubli">Mot de passe oublié ? Demandez au service Informatique.</p>
        </form>
      </section>
    </main>
  )
}

// Œil ouvert : le mot de passe est caché, un clic l'affiche.
function OeilOuvert() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

// Œil barré : le mot de passe est affiché, un clic le cache.
function OeilFerme() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.7 8.5 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M3 3l18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

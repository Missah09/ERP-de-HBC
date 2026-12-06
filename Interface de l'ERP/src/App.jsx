import { useCallback, useEffect, useRef, useState } from 'react'
import { chargerSession, seDeconnecter, MESSAGES } from './api.js'
import { DUREE_CHARGEMENT_MS, VERIFICATION_SESSION_MS } from './config.js'
import Chargement from './pages/Chargement.jsx'
import Connexion from './pages/Connexion.jsx'
import Portail from './pages/Portail.jsx'

const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

export default function App() {
  // écran : 'chargement' | 'connexion' | 'portail'
  const [ecran, setEcran] = useState('chargement')
  const [session, setSession] = useState(null)
  // message affiché sur l'écran de connexion : { genre: 'erreur' | 'attention' | 'info', texte }
  const [avis, setAvis] = useState(null)
  const enCours = useRef(false)

  // Ouverture de l'ERP : écran de chargement (3 s) pendant qu'on demande à GestiStock qui est connecté.
  useEffect(() => {
    let annule = false
    ;(async () => {
      const [resultat] = await Promise.all([
        chargerSession().then(
          (s) => ({ s }),
          (e) => ({ e }),
        ),
        attendre(DUREE_CHARGEMENT_MS),
      ])
      if (annule) return
      if (resultat.s) {
        setSession(resultat.s)
        setEcran('portail')
      } else {
        if (resultat.e) setAvis({ genre: 'erreur', texte: resultat.e.message })
        setEcran('connexion')
      }
    })()
    return () => {
      annule = true
    }
  }, [])

  const renvoyerALaConnexion = useCallback((texte, genre = 'attention') => {
    // Oublier l'application ouverte (#/…) : après reconnexion, on revient aux tuiles.
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname)
    setSession(null)
    setAvis(texte ? { genre, texte } : null)
    setEcran('connexion')
  }, [])

  // Pendant que le portail est ouvert : vérifier la session toutes les 30 s et au retour sur l'onglet.
  const verifier = useCallback(async () => {
    if (enCours.current) return
    enCours.current = true
    try {
      const s = await chargerSession()
      if (!s) renvoyerALaConnexion(MESSAGES.sessionTerminee)
      else setSession(s)
    } catch (e) {
      if (e.genre === 'autre-appareil') renvoyerALaConnexion(e.message)
      // Serveur momentanément injoignable : on ne déconnecte pas, on réessaiera.
    } finally {
      enCours.current = false
    }
  }, [renvoyerALaConnexion])

  useEffect(() => {
    if (ecran !== 'portail') return
    const minuterie = setInterval(verifier, VERIFICATION_SESSION_MS)
    const auRetour = () => document.visibilityState === 'visible' && verifier()
    document.addEventListener('visibilitychange', auRetour)
    return () => {
      clearInterval(minuterie)
      document.removeEventListener('visibilitychange', auRetour)
    }
  }, [ecran, verifier])

  const apresConnexion = (s) => {
    setSession(s)
    setAvis(null)
    setEcran('portail')
  }

  const deconnexion = async () => {
    try {
      await seDeconnecter()
    } catch {
      // Même en cas d'échec, on revient à l'écran de connexion.
    }
    renvoyerALaConnexion(MESSAGES.deconnecte, 'info')
  }

  if (ecran === 'chargement') return <Chargement />
  if (ecran === 'connexion') return <Connexion avis={avis} onConnecte={apresConnexion} />
  return <Portail session={session} onDeconnexion={deconnexion} onVerifierSession={verifier} />
}

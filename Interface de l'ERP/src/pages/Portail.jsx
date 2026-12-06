import { useEffect, useMemo, useRef, useState } from 'react'
import { DUREE_OUVERTURE_APP_MS, pagesVisibles } from '../config.js'
import Chargement from './Chargement.jsx'

// Designs « PAGE D'APPS (onglet1) » à « (onglet4) » du 06/12 : fond bleu HBC, une page par catégorie
// (Outils Techniques, Outils RH, Informations HBC + Projets HBC, Outils Finance), chaque catégorie dans un cadre
// titré, 3 tuiles par ligne. Tailles proportionnelles au design, plafonnées (voir --u dans styles.css).
// Ajouts (absents du design, voulus discrets) : nom et département en haut à gauche, « Se déconnecter » à droite,
// flèches ‹ › en bas, toujours au même endroit, pour changer de page.
// Une application s'ouvre dans le portail (cadre plein écran), avec un petit bouton flottant « ‹ Page d'accueil »
// en bas à droite, posé par l'ERP par-dessus l'application (l'application elle-même n'est pas modifiée).
export default function Portail({ session, onDeconnexion, onVerifierSession }) {
  const pages = useMemo(() => pagesVisibles(session), [session])
  const applications = useMemo(() => pages.flat().flatMap((cat) => cat.applications), [pages])

  const nbPages = Math.max(1, pages.length)
  const [page, setPage] = useState(0)
  const [bientot, setBientot] = useState(null) // nom de l'application « Bientôt disponible » cliquée
  const [sortie, setSortie] = useState(false)
  // Application ouverte dans le portail (cadre plein écran + bouton « Page d'accueil »).
  // L'adresse du portail garde sa trace (#/gestistock) : F5 la rouvre, la flèche « Retour » du navigateur la ferme.
  const [appOuverte, setAppOuverte] = useState(() => appDepuisAdresse(applications))
  // Écran de chargement de l'application : 'chargement' → null, sans fondu (choix du 04/12).
  // Il s'affiche dès le clic et reste au moins DUREE_OUVERTURE_APP_MS **et** jusqu'à ce que l'application soit
  // chargée derrière (en ligne, un serveur qui se réveille peut prendre une minute) : pas de page blanche ni de flash.
  const [phase, setPhase] = useState(() => (appDepuisAdresse(applications) ? 'chargement' : null))
  const [appChargee, setAppChargee] = useState(false)
  const [delaiPasse, setDelaiPasse] = useState(false)
  const [longueAttente, setLongueAttente] = useState(false)
  const minuterie = useRef(null)

  const categories = pages[Math.min(page, nbPages - 1)] || []
  const precedente = page > 0
  const suivante = page < nbPages - 1

  // Flèches gauche / droite du clavier pour changer de page.
  useEffect(() => {
    const touche = (e) => {
      if (appOuverte || ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
      if (e.key === 'ArrowRight') setPage((p) => Math.min(nbPages - 1, p + 1))
      if (e.key === 'ArrowLeft') setPage((p) => Math.max(0, p - 1))
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [nbPages, appOuverte])

  useEffect(() => () => clearTimeout(minuterie.current), [])
  useEffect(() => setBientot(null), [page])

  // Flèche « Retour » / « Suivant » du navigateur : suivre l'adresse (#/code de l'application).
  useEffect(() => {
    const auChangement = () => setAppOuverte(appDepuisAdresse(applications))
    window.addEventListener('popstate', auChangement)
    return () => window.removeEventListener('popstate', auChangement)
  }, [applications])

  // À chaque ouverture d'application (tuile, F5, flèche « Suivant ») : relancer l'écran de chargement.
  useEffect(() => {
    if (!appOuverte) {
      setPhase(null)
      return
    }
    setPhase('chargement')
    setAppChargee(false)
    setDelaiPasse(false)
    setLongueAttente(false)
    const minimum = setTimeout(() => setDelaiPasse(true), DUREE_OUVERTURE_APP_MS)
    // Attente longue (serveur en ligne qui se réveille) : petit message pour rassurer.
    const patience = setTimeout(() => setLongueAttente(true), 4_000)
    // Sécurité : si l'application ne répond jamais, on l'affiche quand même au bout de 90 s.
    const maximum = setTimeout(() => setAppChargee(true), 90_000)
    return () => {
      clearTimeout(minimum)
      clearTimeout(patience)
      clearTimeout(maximum)
    }
  }, [appOuverte])

  // Application chargée + durée minimale passée : court temps pour qu'elle finisse de s'afficher,
  // puis elle remplace d'un coup l'écran de chargement (et le bouton « Page d'accueil » apparaît).
  useEffect(() => {
    if (phase !== 'chargement' || !appChargee || !delaiPasse) return
    const fin = setTimeout(() => setPhase(null), 300)
    return () => clearTimeout(fin)
  }, [phase, appChargee, delaiPasse])

  const ouvrir = (app) => {
    setBientot(null)
    window.history.pushState({ app: app.code }, '', `#/${app.code}`)
    setAppOuverte(app) // l'application se charge derrière l'écran de chargement
  }

  // « Page d'accueil » : retour direct aux tuiles, en un clic.
  // (Avant le 06/12 à 23 h 50 : history.back(). Mais chaque clic dans le menu d'une application ajoute une étape
  // à l'historique du navigateur : le bouton remontait alors les écrans de l'application un par un.)
  const revenirAuxApplications = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setAppOuverte(null)
  }

  const montrerBientot = (nom) => {
    setBientot(nom.replace('\n', ' '))
    clearTimeout(minuterie.current)
    minuterie.current = setTimeout(() => setBientot(null), 5000)
  }

  const deconnexion = async () => {
    setSortie(true)
    await onDeconnexion()
  }

  const roles = (session?.roles || []).join(', ')

  const nomApp = appOuverte ? appOuverte.nom.replace('\n', ' ') : ''

  // Pendant l'ouverture d'une application, l'écran de chargement recouvre tout, et l'application reste
  // invisible derrière jusqu'à la fin du chargement (on ne l'aperçoit jamais à moitié construite).
  return (
    <>
    <div
      className="portail"
      {...(appOuverte ? { inert: '', 'aria-hidden': true } : {})}
      // Application affichée : le portail (nom, département, « Se déconnecter ») est entièrement caché.
      style={appOuverte && phase === null ? { visibility: 'hidden' } : undefined}
    >
      <header className="portail-compte">
        <span className="portail-personne" title={roles ? `Rôles : ${roles}` : undefined}>
          <strong>{session?.nomComplet}</strong>
          {session?.departement && <span className="portail-personne-detail"> · {session.departement}</span>}
        </span>
        <button type="button" className="bouton-discret" onClick={deconnexion} disabled={sortie}>
          <IconeSortie /> {sortie ? 'Déconnexion…' : 'Se déconnecter'}
        </button>
      </header>

      <main className="portail-contenu">
        <h1 className="lecteur-seulement">Vos applications</h1>

        <div className="pages-categories" aria-label={`Applications, page ${page + 1} sur ${nbPages}`}>
          {categories.map((cat) => (
            <section key={cat.titre} className="categorie">
              <h2 className="categorie-titre">{cat.titre}</h2>
              <ul className="grille-tuiles">
                {cat.applications.map((app) => (
                  <li key={app.code} className="tuile-case">
                    <Tuile app={app} onBientot={montrerBientot} onOuvrir={ouvrir} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {nbPages > 1 && (
          <nav className="pagination" aria-label="Pages des applications">
            <button
              type="button"
              className="fleche-page"
              onClick={() => setPage((p) => p - 1)}
              disabled={!precedente}
              aria-label="Page précédente"
              title="Page précédente"
            >
              ‹
            </button>
            <button
              type="button"
              className="fleche-page"
              onClick={() => setPage((p) => p + 1)}
              disabled={!suivante}
              aria-label="Page suivante"
              title="Page suivante"
            >
              ›
            </button>
          </nav>
        )}
      </main>

      <div className="bulle-bientot" role="status" aria-live="polite">
        {bientot && (
          <span>
            <strong>{bientot}</strong> : bientôt disponible.
          </span>
        )}
      </div>
    </div>

    {appOuverte && (
      <div className={phase !== null ? 'cadre-app cadre-app-cache' : 'cadre-app'}>
        <iframe
          className="cadre-app-page"
          src={appOuverte.adresse}
          title={nomApp}
          onLoad={() => {
            setAppChargee(true)
            onVerifierSession?.()
          }}
        />
        {/* Le bouton n'apparaît qu'une fois l'écran de chargement terminé. */}
        {phase === null && (
          <button type="button" className="bouton-accueil" onClick={revenirAuxApplications}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Page d'accueil
          </button>
        )}
      </div>
    )}

    {appOuverte && phase !== null && (
      <div className="chargement-portail">
        <Chargement
          titre={nomApp}
          libelle={nomApp}
          message={longueAttente ? 'Chargement en cours, merci de patienter…' : null}
        />
      </div>
    )}
    </>
  )
}

function Tuile({ app, onBientot, onOuvrir }) {
  const contenu = (
    <>
      <span className="tuile-carre">
        <img src={app.image} alt="" />
      </span>
      <span className="tuile-nom">{app.nom}</span>
    </>
  )

  // Application hébergée ailleurs : nouvel onglet du navigateur, sans écran de chargement ni bouton « Page d'accueil ».
  if (app.adresse && app.ouverture === 'onglet') {
    return (
      <a className="tuile" href={app.adresse} target="_blank" rel="noopener noreferrer" title={app.description}>
        {contenu}
      </a>
    )
  }

  if (app.adresse) {
    return (
      <a
        className="tuile"
        href={app.adresse}
        title={app.description}
        onClick={(e) => {
          // Ctrl/Maj/clic molette : laisser le navigateur ouvrir un nouvel onglet, sans écran de chargement.
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
          e.preventDefault()
          onOuvrir(app)
        }}
      >
        {contenu}
      </a>
    )
  }
  return (
    <button
      type="button"
      className="tuile tuile-indisponible"
      onClick={() => onBientot(app.nom)}
      aria-label={`${app.nom.replace('\n', ' ')} : bientôt disponible`}
    >
      {contenu}
    </button>
  )
}

function IconeSortie() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M10 8l-4 4 4 4M6 12h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function appDepuisAdresse(applications) {
  const code = window.location.hash.replace(/^#\/?/, '')
  return applications.find((a) => a.adresse && a.ouverture !== 'onglet' && a.code === code) || null
}

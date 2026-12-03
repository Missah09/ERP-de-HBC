import { useEffect, useMemo, useRef, useState } from 'react'
import { AFFICHER_TUILES_VIDES, TUILES_PAR_PAGE, applicationsVisibles } from '../config.js'

// Designs « PAGE D'APPS (page1) » et « (page2) » : fond bleu HBC. Adapté le 03/12 à la demande :
// 3 tuiles par ligne (9 par page), tuiles et texte plus petits.
// Ajouts (absents du design, voulus discrets) : nom et département en haut à gauche, « Se déconnecter » à droite,
// flèches ‹ › en bas, toujours au même endroit, pour changer de page.
export default function Portail({ session, onDeconnexion }) {
  const applications = useMemo(() => {
    const liste = applicationsVisibles(session)
    if (!AFFICHER_TUILES_VIDES) return liste
    const vides = (TUILES_PAR_PAGE - (liste.length % TUILES_PAR_PAGE)) % TUILES_PAR_PAGE
    return [...liste, ...Array.from({ length: vides }, (_, i) => ({ code: `vide-${i}`, nom: 'App', vide: true }))]
  }, [session])

  const nbPages = Math.max(1, Math.ceil(applications.length / TUILES_PAR_PAGE))
  const [page, setPage] = useState(0)
  const [bientot, setBientot] = useState(null) // nom de l'application « Bientôt disponible » cliquée
  const [sortie, setSortie] = useState(false)
  const minuterie = useRef(null)

  const tuiles = applications.slice(page * TUILES_PAR_PAGE, (page + 1) * TUILES_PAR_PAGE)
  const precedente = page > 0
  const suivante = page < nbPages - 1

  // Flèches gauche / droite du clavier pour changer de page.
  useEffect(() => {
    const touche = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
      if (e.key === 'ArrowRight') setPage((p) => Math.min(nbPages - 1, p + 1))
      if (e.key === 'ArrowLeft') setPage((p) => Math.max(0, p - 1))
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [nbPages])

  useEffect(() => () => clearTimeout(minuterie.current), [])
  useEffect(() => setBientot(null), [page])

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

  return (
    <div className="portail">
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

        <ul className="grille-tuiles" aria-label={`Applications, page ${page + 1} sur ${nbPages}`}>
          {tuiles.map((app) => (
            <li key={app.code} className="tuile-case">
              <Tuile app={app} onBientot={montrerBientot} />
            </li>
          ))}
        </ul>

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
  )
}

function Tuile({ app, onBientot }) {
  if (app.vide) {
    return (
      <div className="tuile tuile-vide" aria-hidden="true">
        <span className="tuile-carre" />
        <span className="tuile-nom">App</span>
      </div>
    )
  }

  const contenu = (
    <>
      <span className="tuile-carre">
        <img src={app.image} alt="" />
      </span>
      <span className="tuile-nom">{app.nom}</span>
    </>
  )

  if (app.adresse) {
    return (
      <a className="tuile" href={app.adresse} title={app.description}>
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

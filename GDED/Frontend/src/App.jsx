import { useEffect, useState } from 'react'
import { MODE_DEMO, ADRESSE_ERP } from './config.js'
import { chargerSession, choisirProfilDemo, profilDemo } from './session.js'
import { ROLES } from './donnees/references.js'
import { aLeRole, voitBudgets } from './donnees/service.js'
import { useDonnees } from './composants/Communs.jsx'
import MenuLateral from './composants/MenuLateral.jsx'
import TableauDeBord from './pages/TableauDeBord.jsx'
import Saisie from './pages/Saisie.jsx'
import ValideurN1 from './pages/ValideurN1.jsx'
import Comptable from './pages/Comptable.jsx'
import ValideurN2 from './pages/ValideurN2.jsx'
import Tresorerie from './pages/Tresorerie.jsx'
import Budgets from './pages/Budgets.jsx'
import Journal from './pages/Journal.jsx'

// Écrans du GDED, dans l'ordre du menu. `voit` dit à qui l'écran est proposé.
export const ECRANS = [
  { code: 'tableau', libelle: 'Tableau de bord', voit: () => true, Page: TableauDeBord },
  { code: 'saisie', libelle: 'Saisie', voit: (m) => aLeRole(m, ROLES.SAISISSEUR), Page: Saisie },
  { code: 'valideur-n1', libelle: 'Valideur N1', voit: (m) => aLeRole(m, ROLES.N1), Page: ValideurN1, compteur: 'n1' },
  { code: 'comptable', libelle: 'Comptable', voit: (m) => aLeRole(m, ROLES.COMPTABLE), Page: Comptable, compteur: 'comptable' },
  { code: 'valideur-n2', libelle: 'Valideur N2', voit: (m) => aLeRole(m, ROLES.N2), Page: ValideurN2, compteur: 'n2' },
  { code: 'tresorerie', libelle: 'Trésorerie', voit: (m) => aLeRole(m, ROLES.TRESORIER), Page: Tresorerie, compteur: 'tresorerie' },
  { code: 'budgets', libelle: 'Budgets', voit: (m) => voitBudgets(m), Page: Budgets, compteur: 'budgets' },
  { code: 'journal', libelle: 'Journal', voit: () => true, Page: Journal },
]

// Écran ouvert à l'arrivée : celui du travail principal de la personne.
function ecranParDefaut(moi) {
  if (moi.roles.includes(ROLES.ADMIN)) return 'tableau'
  if (moi.roles.includes(ROLES.SAISISSEUR)) return 'saisie'
  if (moi.roles.includes(ROLES.N1)) return 'valideur-n1'
  if (moi.roles.includes(ROLES.COMPTABLE)) return 'comptable'
  if (moi.roles.includes(ROLES.N2)) return 'valideur-n2'
  if (moi.roles.includes(ROLES.TRESORIER)) return 'tresorerie'
  return 'tableau'
}

function lireAdresse() {
  return window.location.hash.replace(/^#\/?/, '').split('/')[0]
}

export default function App() {
  const [moi, setMoi] = useState(MODE_DEMO ? profilDemo() : undefined)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (MODE_DEMO) return
    let actif = true
    const verifier = () =>
      chargerSession()
        .then((s) => actif && setMoi(s))
        .catch((e) => actif && setErreur(e.message))
    verifier()
    const t = setInterval(verifier, 30000)
    return () => {
      actif = false
      clearInterval(t)
    }
  }, [])

  if (erreur) return <PageMessage titre="GDED indisponible">{erreur}</PageMessage>
  if (moi === undefined) return <PageMessage titre="Chargement…" />
  if (moi === null)
    return (
      <PageMessage titre="Vous n'êtes pas connecté">
        Connectez-vous depuis l'accueil de l'ERP, puis ouvrez la tuile GDED.
        <p>
          <a className="btn principal" href={ADRESSE_ERP} target="_top">
            Aller à l'accueil de l'ERP
          </a>
        </p>
      </PageMessage>
    )

  return (
    <Interface
      key={moi.identifiant}
      moi={moi}
      changerProfil={(id) => {
        choisirProfilDemo(id)
        window.location.hash = ''
        setMoi(profilDemo())
      }}
    />
  )
}

function Interface({ moi, changerProfil }) {
  useDonnees()
  const ecrans = ECRANS.filter((e) => e.voit(moi))
  const [code, setCode] = useState(() => {
    const c = lireAdresse()
    return ecrans.some((e) => e.code === c) ? c : ecranParDefaut(moi)
  })
  const [menuCache, setMenuCache] = useState(() => {
    try {
      return window.localStorage.getItem('gded:menu-cache') === '1'
    } catch {
      return false
    }
  })
  const [menuOuvert, setMenuOuvert] = useState(false)

  useEffect(() => {
    const suivre = () => {
      const c = lireAdresse()
      if (ecrans.some((e) => e.code === c)) setCode(c)
    }
    window.addEventListener('hashchange', suivre)
    return () => window.removeEventListener('hashchange', suivre)
  }, [ecrans.length])

  useEffect(() => {
    if (lireAdresse() !== code) window.history.replaceState(null, '', '#' + code)
    const e = ECRANS.find((x) => x.code === code)
    document.title = `${e?.libelle || 'GDED'} – GDED`
  }, [code])

  // Changer d'écran ne crée pas d'étape dans l'historique du navigateur : dans l'accueil de l'ERP,
  // « ‹ Page d'accueil » et la flèche « Retour » ramènent ainsi aux tuiles, pas à l'écran précédent du GDED.
  const aller = (c) => {
    setCode(c)
    setMenuOuvert(false)
    window.history.replaceState(null, '', '#' + c)
  }

  const cacherMenu = (v) => {
    setMenuCache(v)
    try {
      window.localStorage.setItem('gded:menu-cache', v ? '1' : '0')
    } catch {
      // sans stockage : le choix vaut pour cette page
    }
  }

  const ecran = ecrans.find((e) => e.code === code) || ecrans[0]
  const Page = ecran.Page

  return (
    <div className={`appli ${menuCache ? 'menu-cache' : ''} ${menuOuvert ? 'menu-ouvert' : ''}`}>
      {!menuCache && (
        <MenuLateral
          moi={moi}
          ecrans={ecrans}
          actif={ecran.code}
          aller={aller}
          cacher={() => (window.innerWidth <= 900 ? setMenuOuvert(false) : cacherMenu(true))}
          changerProfil={changerProfil}
        />
      )}
      <main className="contenu">
        <Page moi={moi} aller={aller} montrerMenu={() => (window.innerWidth <= 900 ? setMenuOuvert(true) : cacherMenu(false))} />
      </main>
    </div>
  )
}

function PageMessage({ titre, children }) {
  return (
    <div style={{ display: 'grid', placeItems: 'center', height: '100%', padding: 24 }}>
      <div className="carte" style={{ maxWidth: 520, textAlign: 'center' }}>
        <h1 style={{ marginTop: 0, fontSize: 22 }}>{titre}</h1>
        {children && <div style={{ color: 'var(--gris-texte)' }}>{children}</div>}
      </div>
    </div>
  )
}

import tuileGded from '../assets/gded.png'
import { MODE_DEMO } from '../config.js'
import { compteurs, nomDepartement, reinitialiserDemo } from '../donnees/service.js'
import {
  IconeBudgets,
  IconeComptable,
  IconeJournal,
  IconeSaisie,
  IconeTableau,
  IconeTresorerie,
  IconeValideur1,
  IconeValideur2,
} from './Icones.jsx'

const ICONES = {
  tableau: IconeTableau,
  saisie: IconeSaisie,
  'valideur-n1': IconeValideur1,
  comptable: IconeComptable,
  'valideur-n2': IconeValideur2,
  tresorerie: IconeTresorerie,
  budgets: IconeBudgets,
  journal: IconeJournal,
}

export default function MenuLateral({ moi, ecrans, actif, aller, cacher, changerProfil }) {
  const nb = compteurs(moi)
  return (
    <aside className="menu" aria-label="Menu du GDED">
      <div className="menu-marque">
        <span className="tuile-gded">
          <img src={tuileGded} alt="" />
        </span>
        <div>
          <div className="nom">GDED</div>
          <span className="societe">H.B.C</span>
        </div>
        <button type="button" className="menu-cacher" onClick={cacher} title="Cacher le menu" aria-label="Cacher le menu">
          «
        </button>
      </div>

      <nav>
        {ecrans.map((e) => {
          const Icone = ICONES[e.code]
          const n = e.compteur ? nb[e.compteur] : 0
          return (
            <a
              key={e.code}
              href={'#' + e.code}
              className={`menu-lien ${actif === e.code ? 'actif' : ''}`}
              aria-current={actif === e.code ? 'page' : undefined}
              onClick={(ev) => {
                ev.preventDefault()
                aller(e.code)
              }}
            >
              <Icone />
              <span className="libelle">{e.libelle}</span>
              {n > 0 && (
                <span className="compteur" aria-label={`${n} à traiter`}>
                  {n}
                </span>
              )}
            </a>
          )
        })}
      </nav>

      <div className="menu-bas">
        {MODE_DEMO && (
          <div className="demo">
            <label>VERSION DE DÉMONSTRATION</label>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Remettre les données d’exemple ? Les DED et budgets saisis pendant les essais seront effacés.')) reinitialiserDemo()
              }}
            >
              Remettre les données d’exemple
            </button>
          </div>
        )}
        <div className="carte-compte">
          <div className="nom">{moi.nomComplet}</div>
          <div className="details">
            {nomDepartement(moi.departement)} · {moi.roles.includes('Administrateur') ? 'Administrateur' : moi.roles.join(', ')}
          </div>
        </div>
      </div>
    </aside>
  )
}

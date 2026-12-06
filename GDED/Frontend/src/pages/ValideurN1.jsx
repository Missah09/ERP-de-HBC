import { ROLES } from '../donnees/references.js'
import { fileN1, nomDepartement, refuserN1, traiteesN1, validerN1 } from '../donnees/service.js'
import { dateHeure } from '../format.js'
import EcranValidation from '../composants/EcranValidation.jsx'
import { InfosDed, LignesDed } from '../composants/FicheDed.jsx'
import { Etapes, PastilleStatut } from '../composants/Communs.jsx'

function Detail({ d }) {
  return (
    <>
      <div className="detail-entete">
        <h2>DED {d.reference}</h2>
        <PastilleStatut d={d} />
      </div>
      <p className="sous-ligne" style={{ marginTop: -6 }}>
        Saisie par {d.saisisseur.nom} · {nomDepartement(d.departement)} · envoyée le {dateHeure(d.envoye_le)}
      </p>
      <LignesDed d={d} />
      <InfosDed d={d} avecDemandeur={false} />
      <h3 className="section-titre">Suivi</h3>
      <Etapes d={d} />
    </>
  )
}

export default function ValideurN1({ moi, montrerMenu }) {
  const admin = moi.roles.includes(ROLES.ADMIN)
  return (
    <EcranValidation
      titre="Validations — Niveau 1"
      sousTitre={admin ? 'Tous les départements' : `DED du département ${nomDepartement(moi.departement)}`}
      montrerMenu={montrerMenu}
      file={fileN1(moi)}
      traitees={traiteesN1(moi)}
      sousLigne={(d) => `${nomDepartement(d.departement)} · ${d.beneficiaire.nom}`}
      Detail={Detail}
      valider={(id, c) => validerN1(moi, id, c)}
      refuser={(id, m) => refuserN1(moi, id, m)}
      apresValidation="Elle part chez le Comptable pour la catégorie et l’imputation budgétaire."
    />
  )
}

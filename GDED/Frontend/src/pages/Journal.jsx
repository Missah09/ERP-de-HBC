import { EntetePage } from '../composants/Communs.jsx'

// Journal : contenu à définir plus tard (décision du 06/12/2026). Page blanche avec le titre seulement.
export default function Journal({ montrerMenu }) {
  return (
    <>
      <EntetePage titre="Journal" montrerMenu={montrerMenu} />
      <div className="page-blanche" />
    </>
  )
}

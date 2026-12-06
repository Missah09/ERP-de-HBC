import logo from '../assets/logo-hbc.png'

// Design « PAGE DE CHARGEMENT (3 secondes) ».
// Sert aussi à l'ouverture d'une application : le nom de l'application remplace « ERP ».
export default function Chargement({ titre = 'ERP', libelle = 'l’ERP HBC', message = null }) {
  const long = titre.length > 5
  return (
    <main className="chargement" aria-busy="true" aria-label={`Ouverture de ${libelle}`}>
      <div className="chargement-cadre">
        <span className={long ? 'chargement-titre chargement-titre-long' : 'chargement-titre'}>{titre}</span>
      </div>
      {message && <p className="chargement-message">{message}</p>}
      <img className="chargement-logo" src={logo} alt="H.B.C – To create a sustainable future" />
      <p className="lecteur-seulement" role="status">
        Ouverture de {libelle}…
      </p>
    </main>
  )
}

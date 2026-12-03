import logo from '../assets/logo-hbc.png'

// Design « PAGE DE CHARGEMENT (3 secondes) ».
export default function Chargement() {
  return (
    <main className="chargement" aria-busy="true" aria-label="Ouverture de l’ERP HBC">
      <div className="chargement-cadre">
        <span className="chargement-titre">ERP</span>
      </div>
      <img className="chargement-logo" src={logo} alt="H.B.C – To create a sustainable future" />
      <p className="lecteur-seulement" role="status">
        Ouverture de l’ERP HBC…
      </p>
    </main>
  )
}

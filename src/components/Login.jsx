import { useState } from 'react'
import { connecter } from '../api.js'
import logo from '../assets/caresync.png'

function Login({ onConnexion }) {
  const [nomUtilisateur, setNomUtilisateur] = useState('')
  const [motPasse, setMotPasse] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!nomUtilisateur.trim() || !motPasse) {
      setErreur('Veuillez saisir votre nom d’utilisateur et votre mot de passe.')
      return
    }

    setEnvoiEnCours(true)
    setErreur('')
    try {
      const reponse = await connecter(nomUtilisateur.trim(), motPasse)
      onConnexion(reponse.utilisateur)
    } catch (err) {
      setErreur(err.message)
      setEnvoiEnCours(false)
    }
  }

  return (
    <main className="page-connexion">
      <form className="carte-connexion" onSubmit={handleSubmit}>
        <img className="logo" src={logo} alt="CareSync" />
        <h1>Connexion</h1>
        <p className="texte-discret">Accédez à votre espace de gestion médicale.</p>

        <label>
          Nom d’utilisateur
          <input
            value={nomUtilisateur}
            onChange={(e) => setNomUtilisateur(e.target.value)}
            autoComplete="username"
            autoFocus
          />
        </label>

        <label>
          Mot de passe
          <input
            type="password"
            value={motPasse}
            onChange={(e) => setMotPasse(e.target.value)}
            autoComplete="current-password"
          />
        </label>

        {erreur && <p className="alerte alerte-erreur">{erreur}</p>}

        <button className="btn btn-principal" type="submit" disabled={envoiEnCours}>
          {envoiEnCours ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </main>
  )
}

export default Login

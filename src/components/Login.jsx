import { useState } from 'react'
import logo from '../assets/caresync.png'
import { usePopup } from '../context/popupContext.js'
import { findUserByCredentials } from '../data/usersData.js'
import Icon from './Icon.jsx'

function Login({ users, onLogin }) {
  const { notify } = usePopup()
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!email.trim() || !motDePasse) {
      const message = 'Veuillez saisir votre adresse courriel et votre mot de passe.'
      setError(message)
      notify({
        tone: 'error',
        title: 'Champs requis',
        message,
        record: false,
      })
      return
    }

    const user = findUserByCredentials(users, email, motDePasse)
    if (!user) {
      const message = 'Adresse courriel ou mot de passe incorrect.'
      setError(message)
      notify({
        tone: 'error',
        title: 'Connexion refusée',
        message,
        record: false,
      })
      return
    }

    onLogin(user)
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="brand-logo">
          <img src={logo} alt="CareSync" />
        </div>

        <div className="login-heading">
          <h1>Connexion</h1>
          <p>Accédez à votre espace de gestion médicale.</p>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-email">
              Adresse courriel <span className="required-mark">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              autoFocus
              placeholder="nom@caresync.ht"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (error) setError('')
              }}
              aria-invalid={Boolean(error)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password">
              Mot de passe <span className="required-mark">*</span>
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Votre mot de passe"
              value={motDePasse}
              onChange={(event) => {
                setMotDePasse(event.target.value)
                if (error) setError('')
              }}
              aria-invalid={Boolean(error)}
            />
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button className="btn btn-primary login-submit" type="submit">
            <Icon name="connexion" size={16} />
            Se connecter
          </button>
        </form>
      </div>
    </main>
  )
}

export default Login

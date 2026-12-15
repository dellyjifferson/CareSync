import { useState } from 'react'
import logo from '../assets/caresync.png'
import { usePopup } from '../context/popupContext.js'
import { authenticateUser } from '../api/authApi.js'
import Icon from './Icon.jsx'

function Login({ onLogin, onBack }) {
  const { notify } = usePopup()
  const [nomUtilisateur, setNomUtilisateur] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!nomUtilisateur.trim() || !motDePasse) {
      const message = 'Veuillez saisir votre nom d’utilisateur et votre mot de passe.'
      setError(message)
      notify({
        tone: 'error',
        title: 'Champs requis',
        message,
        record: false,
      })
      return
    }

    setIsSubmitting(true)
    setError('')
    try {
      const user = await authenticateUser(nomUtilisateur.trim(), motDePasse)
      onLogin(user)
    } catch (loginError) {
      setError(loginError.message)
      notify({
        tone: 'error',
        title: 'Connexion refusée',
        message: loginError.message,
        record: false,
      })
    } finally {
      setIsSubmitting(false)
    }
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
            <label htmlFor="login-username">
              Nom d’utilisateur <span className="required-mark">*</span>
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              autoFocus
              placeholder="Votre nom d’utilisateur"
              value={nomUtilisateur}
              onChange={(event) => {
                setNomUtilisateur(event.target.value)
                if (error) setError('')
              }}
              aria-invalid={Boolean(error)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password">
              Mot de passe <span className="required-mark">*</span>
            </label>
            <div className="login-password-wrap">
              <input
                id="login-password"
                type={isPasswordVisible ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                value={motDePasse}
                onChange={(event) => {
                  setMotDePasse(event.target.value)
                  if (error) setError('')
                }}
                aria-invalid={Boolean(error)}
              />
              <button
                className="login-password-toggle"
                type="button"
                aria-label={isPasswordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                aria-pressed={isPasswordVisible}
                aria-controls="login-password"
                disabled={isSubmitting}
                onClick={() => setIsPasswordVisible((visible) => !visible)}
              >
                <Icon name={isPasswordVisible ? 'oeilMasque' : 'oeil'} size={18} />
              </button>
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button className="btn btn-primary login-submit" type="submit" disabled={isSubmitting}>
            <Icon name="connexion" size={16} />
            {isSubmitting ? 'Connexion…' : 'Se connecter'}
          </button>
          <button
            className="text-button login-back"
            type="button"
            onClick={onBack}
            disabled={isSubmitting}
          >
            Retour à l’accueil
          </button>
        </form>
      </div>
    </main>
  )
}

export default Login

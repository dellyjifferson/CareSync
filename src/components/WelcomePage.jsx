import logo from '../assets/caresync.png'
import Icon from './Icon.jsx'

function WelcomePage({ onLogin }) {
  const year = new Date().getFullYear()

  return (
    <main className="welcome-page">
      <header className="welcome-header">
        <strong>CareSync</strong>
        <span>Système de gestion hospitalière</span>
      </header>

      <section className="welcome-brand-panel" aria-label="Identité CareSync">
        <div className="welcome-brand-logo">
          <img src={logo} alt="CareSync" />
        </div>
      </section>

      <section className="welcome-content">
        <div className="welcome-content-inner">
          <span className="welcome-eyebrow">GESTION MÉDICALE</span>
          <h1>Bienvenue sur CareSync</h1>
          <p>
            Retrouvez dans un même espace les dossiers patients, les consultations
            et les prescriptions de l’établissement.
          </p>
          <button className="btn btn-primary welcome-login-button" type="button" onClick={onLogin}>
            <Icon name="connexion" size={16} />
            Se connecter
          </button>
        </div>
      </section>

      <footer className="welcome-footer">
        <span>© {year} CareSync</span>
        <span>Système de gestion hospitalière</span>
      </footer>
    </main>
  )
}

export default WelcomePage

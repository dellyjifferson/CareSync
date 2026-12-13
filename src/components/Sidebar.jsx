import logo from '../assets/caresync.png'
import Icon from './Icon.jsx'

const navigation = [
  { label: 'Vue d’ensemble', icon: 'accueil', active: true },
  { label: 'Patients', icon: 'patients' },
  { label: 'Consultations', icon: 'consultations' },
  { label: 'Prescriptions', icon: 'prescriptions' },
  { label: 'Équipe médicale', icon: 'equipe' },
]

function Sidebar({ isOpen, onClose }) {
  return (
    <>
      <button
        className={`sidebar-backdrop${isOpen ? ' is-visible' : ''}`}
        type="button"
        aria-label="Fermer le menu"
        onClick={onClose}
      />
      <aside className={`sidebar${isOpen ? ' is-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">
            <img src={logo} alt="CareSync" />
          </div>
          <span className="brand-caption">GESTION MÉDICALE</span>
        </div>

        <div className="sidebar-section-label">MENU PRINCIPAL</div>
        <nav className="sidebar-nav" aria-label="Navigation principale">
          {navigation.map((item) => (
            <button
              className={`nav-item${item.active ? ' is-active' : ''}`}
              type="button"
              key={item.label}
              aria-current={item.active ? 'page' : undefined}
              disabled={!item.active}
              title={item.active ? undefined : 'Section en préparation'}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.active && <span className="nav-active-mark" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-mark">
              <Icon name="stethoscope" size={19} />
            </div>
            <p>Un espace pensé pour mieux prendre soin.</p>
            <span>CareSync · Votre santé, en harmonie.</span>
          </div>
          <button className="nav-item settings-item" type="button" disabled>
            <span className="settings-dot" />
            <span>Paramètres</span>
          </button>
          <div className="sidebar-version">Projet final · React JS</div>
        </div>
      </aside>
    </>
  )
}

export default Sidebar

import logo from '../assets/caresync.png'
import { canAccess } from '../data/usersData.js'
import Icon from './Icon.jsx'

const navigation = [
  { key: 'overview', label: 'Vue d’ensemble', icon: 'accueil', enabled: true },
  { key: 'patients', label: 'Patients', icon: 'patients', enabled: false },
  { key: 'consultations', label: 'Consultations', icon: 'consultations', enabled: false },
  { key: 'prescriptions', label: 'Prescriptions', icon: 'prescriptions', enabled: true },
  { key: 'equipe', label: 'Équipe médicale', icon: 'equipe', enabled: false },
  { key: 'utilisateurs', label: 'Utilisateurs', icon: 'comptes', enabled: true },
]

function Sidebar({ currentUser, isOpen, onClose, activePage = 'overview', onSelectPage }) {
  const visibleNavigation = navigation.filter((item) => canAccess(currentUser, item.key))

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
          {visibleNavigation.map((item) => {
            const isActive = item.key === activePage
            return (
              <button
                className={`nav-item${isActive ? ' is-active' : ''}`}
                type="button"
                key={item.key}
                aria-current={isActive ? 'page' : undefined}
                disabled={!item.enabled}
                title={item.enabled ? item.label : 'Section en préparation'}
                onClick={() => {
                  if (!item.enabled) return
                  onSelectPage?.(item.key)
                  onClose()
                }}
              >
                <Icon name={item.icon} size={19} />
                <span>{item.label}</span>
                {isActive && <span className="nav-active-mark" />}
              </button>
            )
          })}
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

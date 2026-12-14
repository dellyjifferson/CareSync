import logo from '../assets/caresync.png'
import { canAccess, getInitials } from '../data/usersData.js'
import Icon from './Icon.jsx'

const navigation = [
  { key: 'overview', label: 'Vue d’ensemble', icon: 'accueil', enabled: true },
  { key: 'patients', label: 'Patients', icon: 'patients', enabled: false },
  { key: 'consultations', label: 'Consultations & RDV', icon: 'consultations', enabled: true },
  { key: 'prescriptions', label: 'Prescriptions', icon: 'prescriptions', enabled: true },
  { key: 'equipe', label: 'Équipe médicale', icon: 'equipe', enabled: false },
  { key: 'utilisateurs', label: 'Utilisateurs', icon: 'comptes', enabled: true },
]

function Sidebar({
  currentUser,
  isOpen,
  onClose,
  isCollapsed = false,
  onToggleCollapse,
  activePage = 'overview',
  onSelectPage,
}) {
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
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <div className="brand-logo">
              <img src={logo} alt="CareSync" />
            </div>
            <span className="brand-caption">GESTION MÉDICALE</span>
          </div>

          <button
            className="sidebar-collapse-btn"
            type="button"
            aria-label="Réduire la barre latérale"
            aria-expanded={!isCollapsed}
            title="Réduire la barre latérale"
            onClick={onToggleCollapse}
          >
            <Icon name="chevronGauche" size={16} />
          </button>
        </div>

        <div className="sidebar-expand-row">
          <button
            className="sidebar-collapse-btn"
            type="button"
            aria-label="Développer la barre latérale"
            aria-expanded={!isCollapsed}
            title="Développer la barre latérale"
            onClick={onToggleCollapse}
          >
            <Icon name="chevronDroite" size={16} />
          </button>
        </div>

        <div className="sidebar-section-label">Menu principal</div>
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
                title={item.enabled ? item.label : `${item.label} — module à venir`}
                onClick={() => {
                  if (!item.enabled) return
                  onSelectPage?.(item.key)
                  onClose()
                }}
              >
                <Icon name={item.icon} size={18} />
                <span className="nav-item-label">{item.label}</span>
                {!item.enabled && <span className="nav-item-tag">Bientôt</span>}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user-card" title={`${currentUser.nom} · ${currentUser.role}`}>
            <span className="user-avatar">{getInitials(currentUser.nom)}</span>
            <div className="sidebar-user-meta">
              <strong>{currentUser.nom}</strong>
              <span>{currentUser.role}</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}

export default Sidebar

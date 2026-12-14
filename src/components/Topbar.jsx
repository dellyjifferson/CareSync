import { useEffect, useRef, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { getInitials } from '../data/usersData.js'
import Icon from './Icon.jsx'

const DEFAULT_HISTORY_ICONS = {
  success: 'valider',
  info: 'info',
  warning: 'alerte',
  error: 'alerte',
}

function Topbar({
  currentUser,
  onLogout,
  onMenuClick,
  pageTitle = 'Vue d’ensemble',
  searchTerm,
  onSearchChange,
  showSearch = true,
  searchPlaceholder = 'Rechercher un patient...',
  searchAriaLabel = 'Rechercher dans les consultations récentes',
}) {
  const { history, unreadCount, markAllRead, clearHistory } = usePopup()
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const inputRef = useRef(null)
  const notificationsRef = useRef(null)

  useEffect(() => {
    if (!showSearch) return undefined
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showSearch])

  useEffect(() => {
    if (!isNotificationsOpen) return undefined

    const handlePointerDown = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setIsNotificationsOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsNotificationsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isNotificationsOpen])

  const handleToggleNotifications = () => {
    const next = !isNotificationsOpen
    setIsNotificationsOpen(next)
    if (next) {
      markAllRead()
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-main">
        <button
          className="icon-button menu-button"
          type="button"
          aria-label="Ouvrir ou fermer le menu"
          onClick={onMenuClick}
        >
          <Icon name="menu" size={20} />
        </button>

        <div className="topbar-context">
          <span>SIH CareSync</span>
          <span aria-hidden="true">/</span>
          <strong>{pageTitle}</strong>
        </div>

        {showSearch && (
          <label className="search-field">
            <Icon name="recherche" size={18} />
            <input
              ref={inputRef}
              type="search"
              value={searchTerm}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchAriaLabel}
            />
            <span className="search-shortcut">⌘ K</span>
          </label>
        )}
      </div>

      <div className="topbar-actions">
        <span className="today-label">Espace {currentUser.role.toLocaleLowerCase('fr')}</span>

        <div className="notification-wrap" ref={notificationsRef}>
          <button
            className={`icon-button notification-button${isNotificationsOpen ? ' is-open' : ''}`}
            type="button"
            aria-label={
              unreadCount > 0
                ? `Notifications (${unreadCount} non lue${unreadCount > 1 ? 's' : ''})`
                : 'Notifications'
            }
            aria-expanded={isNotificationsOpen}
            aria-haspopup="dialog"
            onClick={handleToggleNotifications}
          >
            <Icon name="cloche" size={19} />
            {unreadCount > 0 && <span className="notification-dot" />}
          </button>

          {isNotificationsOpen && (
            <div
              className="notifications-popover"
              role="dialog"
              aria-label="Historique des notifications"
            >
              <div className="notifications-popover-header">
                <div>
                  <div className="eyebrow">Notifications</div>
                  <h3>Activité récente</h3>
                </div>
                {history.length > 0 && (
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => {
                      clearHistory()
                      setIsNotificationsOpen(false)
                    }}
                  >
                    Tout effacer
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="notifications-empty">
                  Aucune notification récente pour cette session.
                </div>
              ) : (
                <ul className="notifications-list">
                  {history.map((item) => {
                    const tone = item.tone || 'info'
                    const iconName = item.icon || DEFAULT_HISTORY_ICONS[tone] || 'info'
                    return (
                      <li key={item.id} className="notification-item">
                        <span className={`notification-item-icon is-${tone}`} aria-hidden="true">
                          <Icon name={iconName} size={15} />
                        </span>
                        <div className="notification-item-content">
                          <div className="notification-item-top">
                            <strong>{item.title}</strong>
                            <time>{item.createdAt}</time>
                          </div>
                          {item.message && <p>{item.message}</p>}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="topbar-divider" />

        <div className="user-profile">
          <div className="user-avatar">{getInitials(currentUser.nom)}</div>
          <div className="user-details">
            <span className="user-name">{currentUser.nom}</span>
            <span className="user-role">{currentUser.role}</span>
          </div>
          <button
            className="icon-button logout-button"
            type="button"
            title="Se déconnecter"
            aria-label="Se déconnecter"
            onClick={onLogout}
          >
            <Icon name="deconnexion" size={18} />
          </button>
        </div>
      </div>
    </header>
  )
}

export default Topbar

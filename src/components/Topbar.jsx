import { useEffect, useRef } from 'react'
import Icon from './Icon.jsx'

function Topbar({
  onMenuClick,
  searchTerm,
  onSearchChange,
  showSearch = true,
  searchPlaceholder = 'Rechercher un patient...',
  searchAriaLabel = 'Rechercher dans les consultations récentes',
}) {
  const inputRef = useRef(null)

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

  return (
    <header className="topbar">
      <div className="topbar-main">
        <button
          className="icon-button menu-button"
          type="button"
          aria-label="Ouvrir ou fermer le menu"
          onClick={onMenuClick}
        >
          <Icon name="menu" size={21} />
        </button>
        {showSearch && (
          <label className="search-field">
            <Icon name="recherche" size={19} />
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
        <span className="today-label">Espace de démonstration</span>
        <button className="icon-button notification-button" type="button" aria-label="Notifications">
          <Icon name="cloche" size={19} />
          <span className="notification-dot" />
        </button>
        <div className="topbar-divider" />
        <div className="user-profile">
          <div className="user-avatar">JD</div>
          <div className="user-details">
            <span className="user-name">Jean Delly</span>
            <span className="user-role">Administrateur</span>
          </div>
          <Icon name="fleche" size={16} className="user-chevron" />
        </div>
      </div>
    </header>
  )
}

export default Topbar

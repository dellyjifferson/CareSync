import { useEffect, useRef } from 'react'
import Icon from './Icon.jsx'

const DEFAULT_ICONS = {
  danger: 'alerte',
  warning: 'alerte',
  info: 'info',
  primary: 'valider',
}

const BUTTON_CLASSES = {
  danger: 'btn-danger',
  warning: 'btn-warning',
  info: 'btn-primary',
  primary: 'btn-primary',
}

function ConfirmModal({ dialog, onConfirm, onCancel }) {
  const cardRef = useRef(null)
  const cancelBtnRef = useRef(null)
  const confirmBtnRef = useRef(null)

  useEffect(() => {
    if (!dialog) return undefined

    const previouslyFocused = document.activeElement
    const focusTarget =
      dialog.tone === 'danger' || dialog.tone === 'warning'
        ? cancelBtnRef.current
        : confirmBtnRef.current
    focusTarget?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
        onCancel()
        return
      }

      if (event.key === 'Tab' && cardRef.current) {
        const focusable = cardRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus()
      }
    }
  }, [dialog, onCancel])

  if (!dialog) return null

  const tone = dialog.tone || 'primary'
  const iconName = dialog.icon || DEFAULT_ICONS[tone] || 'info'
  const confirmBtnClass = BUTTON_CLASSES[tone] || 'btn-primary'

  return (
    <div
      className="modal-overlay confirm-modal-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-message"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div className="modal-card modal-card-compact confirm-modal-card" ref={cardRef}>
        <div className="modal-header confirm-modal-header">
          <div className="confirm-modal-heading">
            <span className={`confirm-modal-icon is-${tone}`} aria-hidden="true">
              <Icon name={iconName} size={18} />
            </span>
            <div>
              {dialog.eyebrow && <div className="eyebrow">{dialog.eyebrow}</div>}
              <h2 id="confirm-modal-title">{dialog.title}</h2>
            </div>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Fermer la confirmation"
            onClick={onCancel}
          >
            <Icon name="fermer" size={18} />
          </button>
        </div>

        <p id="confirm-modal-message" className="confirm-text">
          {dialog.message}
        </p>

        {dialog.details && <div className="confirm-detail-box">{dialog.details}</div>}

        <div className="modal-actions">
          <button
            ref={cancelBtnRef}
            className="btn btn-secondary"
            type="button"
            onClick={onCancel}
          >
            {dialog.cancelLabel || 'Annuler'}
          </button>
          <button
            ref={confirmBtnRef}
            className={`btn ${confirmBtnClass}`}
            type="button"
            onClick={onConfirm}
          >
            {dialog.confirmIcon !== false && (
              <Icon name={dialog.confirmIcon || iconName} size={15} />
            )}
            {dialog.confirmLabel || 'Confirmer'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmModal

import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

const DEFAULT_TOAST_ICONS = {
  success: 'valider',
  info: 'info',
  warning: 'alerte',
  error: 'alerte',
}

function ToastItem({ toast, onDismiss }) {
  const [isPaused, setIsPaused] = useState(false)
  const remainingRef = useRef(toast.duration)
  const startedAtRef = useRef(0)

  useEffect(() => {
    if (toast.closing || isPaused || toast.duration <= 0) return undefined

    startedAtRef.current = Date.now()
    const timerId = window.setTimeout(() => {
      onDismiss(toast.id)
    }, remainingRef.current)

    return () => {
      window.clearTimeout(timerId)
      const elapsed = Date.now() - startedAtRef.current
      remainingRef.current = Math.max(0, remainingRef.current - elapsed)
    }
  }, [toast.id, toast.closing, toast.duration, isPaused, onDismiss])

  const tone = toast.tone || 'info'
  const iconName = toast.icon || DEFAULT_TOAST_ICONS[tone] || 'info'
  const isError = tone === 'error'

  return (
    <div
      className={`toast-card toast-${tone}${toast.closing ? ' is-closing' : ''}${
        isPaused ? ' is-paused' : ''
      }`}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <span className="toast-icon" aria-hidden="true">
        <Icon name={iconName} size={16} />
      </span>

      <div className="toast-body">
        {toast.title && <strong className="toast-title">{toast.title}</strong>}
        {toast.message && <p className="toast-message">{toast.message}</p>}
      </div>

      <button
        className="toast-close"
        type="button"
        aria-label="Fermer la notification"
        onClick={() => onDismiss(toast.id)}
      >
        <Icon name="fermer" size={14} />
      </button>

      {toast.duration > 0 && (
        <span
          className="toast-progress"
          aria-hidden="true"
          style={{ '--toast-duration': `${toast.duration}ms` }}
        />
      )}
    </div>
  )
}

function ToastContainer({ toasts, onDismiss }) {
  if (toasts.length === 0) return null

  return (
    <div className="toast-viewport" aria-label="Notifications de l’application">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}

export default ToastContainer

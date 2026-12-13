import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PopupContext } from '../context/popupContext.js'
import ConfirmModal from './ConfirmModal.jsx'
import ToastContainer from './ToastContainer.jsx'

const MAX_VISIBLE_TOASTS = 4
const MAX_HISTORY_ITEMS = 20
const EXIT_ANIMATION_MS = 200

function formatTimeNow() {
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date())
}

function PopupProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [history, setHistory] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [confirmDialog, setConfirmDialog] = useState(null)

  const idCounterRef = useRef(0)
  const exitTimersRef = useRef(new Map())
  const confirmResolverRef = useRef(null)

  const dismissToast = useCallback((id) => {
    setToasts((prev) => {
      const target = prev.find((item) => item.id === id)
      if (!target || target.closing) return prev
      return prev.map((item) => (item.id === id ? { ...item, closing: true } : item))
    })

    if (exitTimersRef.current.has(id)) return

    const timerId = window.setTimeout(() => {
      exitTimersRef.current.delete(id)
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, EXIT_ANIMATION_MS)
    exitTimersRef.current.set(id, timerId)
  }, [])

  const notify = useCallback(
    ({ title, message, tone = 'info', icon, duration, record = true }) => {
      idCounterRef.current += 1
      const id = `toast-${idCounterRef.current}`
      const effectiveDuration = duration ?? (tone === 'error' ? 5000 : 4200)
      const createdAt = formatTimeNow()

      const entry = {
        id,
        title,
        message,
        tone,
        icon,
        duration: effectiveDuration,
        closing: false,
        createdAt,
      }

      setToasts((prev) => [...prev, entry])

      if (record) {
        setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY_ITEMS))
        setUnreadCount((count) => count + 1)
      }

      return id
    },
    [],
  )

  useEffect(() => {
    const active = toasts.filter((item) => !item.closing)
    if (active.length <= MAX_VISIBLE_TOASTS) return undefined
    const oldestId = active[0].id
    const timerId = window.setTimeout(() => dismissToast(oldestId), 0)
    return () => window.clearTimeout(timerId)
  }, [toasts, dismissToast])

  const confirm = useCallback((options) => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(false)
      confirmResolverRef.current = null
    }

    return new Promise((resolve) => {
      confirmResolverRef.current = resolve
      setConfirmDialog(options)
    })
  }, [])

  const resolveConfirm = useCallback((result) => {
    const resolver = confirmResolverRef.current
    confirmResolverRef.current = null
    setConfirmDialog(null)
    resolver?.(result)
  }, [])

  const handleConfirm = useCallback(() => resolveConfirm(true), [resolveConfirm])
  const handleCancel = useCallback(() => resolveConfirm(false), [resolveConfirm])

  const markAllRead = useCallback(() => {
    setUnreadCount(0)
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    setUnreadCount(0)
  }, [])

  useEffect(() => {
    const timers = exitTimersRef.current
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId))
      timers.clear()
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false)
        confirmResolverRef.current = null
      }
    }
  }, [])

  const value = useMemo(
    () => ({
      notify,
      confirm,
      dismissToast,
      history,
      unreadCount,
      markAllRead,
      clearHistory,
      isConfirmOpen: Boolean(confirmDialog),
    }),
    [
      notify,
      confirm,
      dismissToast,
      history,
      unreadCount,
      markAllRead,
      clearHistory,
      confirmDialog,
    ],
  )

  return (
    <PopupContext.Provider value={value}>
      {children}
      <ConfirmModal
        dialog={confirmDialog}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </PopupContext.Provider>
  )
}

export default PopupProvider

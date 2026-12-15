import { useEffect, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import Icon from './Icon.jsx'
import { getPatientById } from '../api/patientApi.js'

function formatPatientDate(value) {
  if (!value) return '—'
  const datePart = value.slice(0, 10)
  const match = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return value

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function displayValue(value) {
  return value || '—'
}

function PatientDetailModal({
  patientId,
  onClose,
  onEdit,
  onDelete,
  onCreateConsultation,
  isStartingConsultation,
  isDeleting,
  actionError,
}) {
  const { isConfirmOpen } = usePopup()
  const [patient, setPatient] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    getPatientById(patientId, controller.signal)
      .then(setPatient)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [patientId, reloadCount])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isConfirmOpen) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, isConfirmOpen])

  const fullName = patient
    ? [patient.Prenom, patient.Nom].filter(Boolean).join(' ')
    : ''

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="patient-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="eyebrow">Fiche patient · #{patientId}</div>
            <h2 id="patient-detail-title">{fullName || `Patient #${patientId}`}</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Fermer la fiche patient"
            onClick={onClose}
          >
            <Icon name="fermer" size={18} />
          </button>
        </div>

        {actionError && (
          <div className="module-error-banner" role="alert">
            {actionError}
          </div>
        )}

        {error && (
          <div className="module-error-banner" role="alert">
            <span>{error}</span>
            <button
              className="btn btn-secondary btn-sm"
              type="button"
              onClick={() => {
                setIsLoading(true)
                setError('')
                setPatient(null)
                setReloadCount((count) => count + 1)
              }}
            >
              Réessayer
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="module-loading-state" role="status">
            <div className="loading-row-skeleton" />
            <div className="loading-row-skeleton" />
          </div>
        ) : (
          patient && (
            <div className="detail-body">
              <div className="detail-status-row">
                <span className="detail-date">Identifiant : {patient.Id_Patient}</span>
                <span className="detail-date">
                  Enregistré le {formatPatientDate(patient.Date_enregistrement)}
                </span>
              </div>

              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Nom</span>
                  <p>{displayValue(patient.Nom)}</p>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Prénom</span>
                  <p>{displayValue(patient.Prenom)}</p>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Sexe</span>
                  <p>{displayValue(patient.Sexe)}</p>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Téléphone</span>
                  <p>{displayValue(patient.Tel)}</p>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Courriel</span>
                  <p>{displayValue(patient.Email)}</p>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Adresse</span>
                  <p>{displayValue(patient.Adresse)}</p>
                </div>
              </div>
            </div>
          )
        )}

        <div className="modal-actions modal-actions-split">
          <div className="modal-actions-group">
            {patient && onDelete && (
              <button
                className="btn btn-danger-ghost"
                type="button"
                disabled={isDeleting}
                onClick={() => onDelete(patient)}
              >
                <Icon name="supprimer" size={15} />
                {isDeleting ? 'Suppression…' : 'Supprimer'}
              </button>
            )}
          </div>
          <div className="modal-actions-group">
            <button className="btn btn-secondary" type="button" onClick={onClose}>
              Fermer
            </button>
            {patient && onCreateConsultation && (
              <button
                className="btn btn-primary"
                type="button"
                disabled={isStartingConsultation}
                onClick={() => onCreateConsultation(patient)}
              >
                <Icon name="plus" size={15} />
                {isStartingConsultation ? 'Chargement des médecins…' : 'Nouvelle consultation'}
              </button>
            )}
            {patient && onEdit && (
              <button
                className="btn btn-primary"
                type="button"
                disabled={isDeleting}
                onClick={() => onEdit(patient)}
              >
                <Icon name="editer" size={15} />
                Modifier
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PatientDetailModal

import { useEffect } from 'react'
import { usePopup } from '../context/popupContext.js'
import { formatPrescriptionDate } from '../data/prescriptionsData.js'
import Icon from './Icon.jsx'

function getStatusClass(statut) {
  if (statut === 'Active') return 'status-terminee'
  if (statut === 'À renouveler') return 'status-en-cours'
  return 'status-a-venir'
}

function PrescriptionDetailModal({ prescription, consultation, onPrint, onEdit, onDelete, onClose }) {
  const { isConfirmOpen } = usePopup()

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isConfirmOpen) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, isConfirmOpen])

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prescription-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="eyebrow">FICHE PRESCRIPTION · {prescription.id}</div>
            <h2 id="prescription-detail-title">{prescription.medicament}</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Fermer la fiche"
            onClick={onClose}
          >
            <Icon name="fermer" size={18} />
          </button>
        </div>

        <div className="detail-body">
          <div className="detail-status-row">
            <span className={`status ${getStatusClass(prescription.statut)}`}>
              <span />
              {prescription.statut}
            </span>
            <span className="detail-date">
              Prescrite le {formatPrescriptionDate(prescription.datePrescription)}
            </span>
          </div>

          {consultation && (
            <div className="linked-consultation-card">
              <span className={`patient-avatar avatar-${consultation.tone}`}>
                {consultation.initials}
              </span>
              <div className="linked-consultation-info">
                <strong>
                  {consultation.patientName} <span>({consultation.patientId})</span>
                </strong>
                <small>
                  Consultation {consultation.id} · {consultation.doctor} · {consultation.reason}
                </small>
              </div>
            </div>
          )}

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Posologie</span>
              <p>{prescription.posologie}</p>
            </div>
            <div className="detail-item">
              <span className="detail-label">Durée du traitement</span>
              <p>{prescription.duree}</p>
            </div>
          </div>

          <div className="detail-item detail-instructions">
            <span className="detail-label">Instructions & recommandations</span>
            <p>
              {prescription.instructions ||
                'Aucune instruction particulière renseignée pour cette prescription.'}
            </p>
          </div>
        </div>

        <div className="modal-actions modal-actions-split">
          <button
            className="btn btn-danger-ghost"
            type="button"
            onClick={() => onDelete(prescription)}
          >
            <Icon name="supprimer" size={15} />
            Supprimer
          </button>
          <div className="modal-actions-group">
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => onPrint(prescription)}
            >
              <Icon name="imprimer" size={15} />
              Imprimer
            </button>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => onEdit(prescription)}
            >
              <Icon name="editer" size={15} />
              Modifier
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PrescriptionDetailModal

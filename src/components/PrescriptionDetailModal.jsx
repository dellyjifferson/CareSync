import { useEffect } from 'react'
import { usePopup } from '../context/popupContext.js'
import { formatPrescriptionDate } from '../data/prescriptionsData.js'
import Icon from './Icon.jsx'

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
            <div className="eyebrow">
              Prescription · consultation #{prescription.consultationId}
            </div>
            <h2 id="prescription-detail-title">
              {consultation?.patientName || 'Prescription'}
            </h2>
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
            <span className="detail-date">
              Consultation du {formatPrescriptionDate(consultation?.dateIso)}
            </span>
          </div>

          {consultation && (
            <div className="linked-consultation-card">
              <span className="patient-avatar">{consultation.initials}</span>
              <div className="linked-consultation-info">
                <strong>
                  {consultation.patientName || 'Patient'} <span>(#{consultation.patientId})</span>
                </strong>
                <small>
                  Consultation #{consultation.id} · {consultation.doctor}
                </small>
              </div>
            </div>
          )}

          <div className="detail-item">
            <span className="detail-label">Texte de la prescription</span>
            <p>{prescription.texte}</p>
          </div>
        </div>

        <div className="modal-actions modal-actions-split">
          {onDelete && (
            <button
              className="btn btn-danger-ghost"
              type="button"
              onClick={() => onDelete(prescription)}
            >
              <Icon name="supprimer" size={15} />
              Supprimer
            </button>
          )}
          <div className="modal-actions-group">
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => onPrint(prescription)}
            >
              <Icon name="imprimer" size={15} />
              Imprimer
            </button>
            {onEdit && (
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => onEdit(prescription)}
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

export default PrescriptionDetailModal

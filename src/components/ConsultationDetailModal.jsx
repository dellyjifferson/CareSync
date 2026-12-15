import { useEffect } from 'react'
import { usePopup } from '../context/popupContext.js'
import { formatDateTimeLabel } from '../data/consultationsData.js'
import Icon from './Icon.jsx'

function ConsultationDetailModal({
  consultation,
  onEdit,
  onDelete,
  isDeleting,
  onClose,
}) {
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
      aria-labelledby="consultation-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="eyebrow">Fiche consultation · #{consultation.id}</div>
            <h2 id="consultation-detail-title">
              {consultation.patientName || 'Consultation'}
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
              Enregistrée le {formatDateTimeLabel(consultation.dateIso)}
            </span>
          </div>

          <div className="linked-consultation-card">
            <span className="patient-avatar">{consultation.initials || 'PT'}</span>
            <div className="linked-consultation-info">
              <strong>
                {consultation.patientName || 'Patient'} <span>(#{consultation.patientId})</span>
              </strong>
              <small>Médecin responsable : {consultation.doctor}</small>
            </div>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Téléphone</span>
              <p>{consultation.telephone || '—'}</p>
            </div>
            <div className="detail-item">
              <span className="detail-label">Poids</span>
              <p>{consultation.poids ? `${consultation.poids} kg` : '—'}</p>
            </div>
            <div className="detail-item">
              <span className="detail-label">Taille</span>
              <p>{consultation.taille ? `${consultation.taille} cm` : '—'}</p>
            </div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Diagnostic</span>
            <p>{consultation.diagnostic || 'Aucun diagnostic renseigné.'}</p>
          </div>
        </div>

        <div className="modal-actions modal-actions-split">
          {onDelete && (
            <button
              className="btn btn-danger-ghost"
              type="button"
              disabled={isDeleting}
              onClick={() => onDelete(consultation)}
            >
              <Icon name="supprimer" size={15} />
              Supprimer
            </button>
          )}
          <div className="modal-actions-group">
            {onEdit && (
              <button
                className="btn btn-primary"
                type="button"
                disabled={isDeleting}
                onClick={() => onEdit(consultation)}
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

export default ConsultationDetailModal

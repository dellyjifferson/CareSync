import { useEffect } from 'react'
import { usePopup } from '../context/popupContext.js'
import { formatDateTimeLabel } from '../data/consultationsData.js'
import Icon from './Icon.jsx'
import StatusBadge from './StatusBadge.jsx'

function ConsultationDetailModal({
  consultation,
  linkedAppointment,
  onOpenAppointment,
  onEdit,
  onDelete,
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
            <div className="eyebrow">Fiche consultation · {consultation.id}</div>
            <h2 id="consultation-detail-title">{consultation.reason}</h2>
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
            <StatusBadge label={consultation.status} />
            <span className="detail-date">
              {formatDateTimeLabel(consultation.dateIso, consultation.heure)}
            </span>
          </div>

          <div className="linked-consultation-card">
            <span className="patient-avatar">{consultation.initials || 'PT'}</span>
            <div className="linked-consultation-info">
              <strong>
                {consultation.patientName} <span>({consultation.patientId})</span>
              </strong>
              <small>Médecin responsable : {consultation.doctor}</small>
            </div>
          </div>

          {linkedAppointment && (
            <div className="detail-relation-card">
              <div className="detail-relation-info">
                <strong>Rendez-vous associé · {linkedAppointment.id}</strong>
                <small>
                  {formatDateTimeLabel(linkedAppointment.dateIso, linkedAppointment.heure)} ·{' '}
                  {linkedAppointment.statut}
                </small>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                type="button"
                onClick={() => onOpenAppointment?.(linkedAppointment)}
              >
                <Icon name="oeil" size={14} />
                Voir le RDV
              </button>
            </div>
          )}

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Motif</span>
              <p>{consultation.reason}</p>
            </div>
            <div className="detail-item">
              <span className="detail-label">Diagnostic</span>
              <p>{consultation.diagnostic || 'Aucun diagnostic renseigné pour le moment.'}</p>
            </div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Observations cliniques</span>
            <p>
              {consultation.observations ||
                'Aucune observation particulière enregistrée pour cette consultation.'}
            </p>
          </div>
        </div>

        <div className="modal-actions modal-actions-split">
          <button
            className="btn btn-danger-ghost"
            type="button"
            onClick={() => onDelete(consultation)}
          >
            <Icon name="supprimer" size={15} />
            Supprimer
          </button>
          <div className="modal-actions-group">
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => onEdit(consultation)}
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

export default ConsultationDetailModal

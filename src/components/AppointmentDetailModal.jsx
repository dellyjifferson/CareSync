import { useEffect } from 'react'
import { usePopup } from '../context/popupContext.js'
import { formatDateTimeLabel, formatEndTime } from '../data/consultationsData.js'
import Icon from './Icon.jsx'
import StatusBadge from './StatusBadge.jsx'

function AppointmentDetailModal({
  appointment,
  linkedConsultation,
  onOpenConsultation,
  onCreateConsultation,
  onConfirmAppointment,
  onCancelAppointment,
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

  const canConfirm = appointment.statut === 'En attente'
  const canCancel = appointment.statut !== 'Annulé' && appointment.statut !== 'Terminé'
  const canCreateConsultation = appointment.statut !== 'Annulé' && !linkedConsultation

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appointment-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="eyebrow">Fiche rendez-vous · {appointment.id}</div>
            <h2 id="appointment-detail-title">{appointment.motif}</h2>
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
            <StatusBadge label={appointment.statut} />
            <span className="detail-date">
              {formatDateTimeLabel(appointment.dateIso, appointment.heure)} –{' '}
              {formatEndTime(appointment.heure, appointment.duree)} ({appointment.duree || 30} min)
            </span>
          </div>

          <div className="linked-consultation-card">
            <span className="patient-avatar">{appointment.initials || 'PT'}</span>
            <div className="linked-consultation-info">
              <strong>
                {appointment.patientName} <span>({appointment.patientId})</span>
              </strong>
              <small>Médecin prévu : {appointment.doctor}</small>
            </div>
          </div>

          {linkedConsultation ? (
            <div className="detail-relation-card">
              <div className="detail-relation-info">
                <strong>Consultation associée · {linkedConsultation.id}</strong>
                <small>
                  {linkedConsultation.reason} · {linkedConsultation.status}
                </small>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                type="button"
                onClick={() => onOpenConsultation?.(linkedConsultation)}
              >
                <Icon name="oeil" size={14} />
                Voir la consultation
              </button>
            </div>
          ) : (
            canCreateConsultation && (
              <div className="detail-relation-card">
                <div className="detail-relation-info">
                  <strong>Aucune consultation ouverte pour ce rendez-vous</strong>
                  <small>Créez directement la consultation associée à ce patient.</small>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  type="button"
                  onClick={() => onCreateConsultation?.(appointment)}
                >
                  <Icon name="plus" size={14} />
                  Ouvrir consultation
                </button>
              </div>
            )
          )}

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Motif</span>
              <p>{appointment.motif}</p>
            </div>
            <div className="detail-item">
              <span className="detail-label">Créneau réservé</span>
              <p>
                {formatDateTimeLabel(appointment.dateIso, appointment.heure)} (
                {appointment.duree || 30} min)
              </p>
            </div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Notes</span>
            <p>{appointment.notes || 'Aucune note particulière renseignée pour ce rendez-vous.'}</p>
          </div>
        </div>

        <div className="modal-actions modal-actions-split">
          <div className="modal-actions-group">
            <button
              className="btn btn-danger-ghost"
              type="button"
              onClick={() => onDelete(appointment)}
            >
              <Icon name="supprimer" size={15} />
              Supprimer
            </button>
            {canCancel && (
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => onCancelAppointment(appointment)}
              >
                <Icon name="annuler" size={15} />
                Annuler le RDV
              </button>
            )}
          </div>

          <div className="modal-actions-group">
            {canConfirm && (
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => onConfirmAppointment(appointment)}
              >
                <Icon name="valider" size={15} />
                Confirmer
              </button>
            )}
            <button className="btn btn-primary" type="button" onClick={() => onEdit(appointment)}>
              <Icon name="editer" size={15} />
              Modifier
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AppointmentDetailModal

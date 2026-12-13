import { useEffect, useMemo, useState } from 'react'
import {
  PRESCRIPTION_STATUSES,
  formatPrescriptionDate,
} from '../data/prescriptionsData.js'
import Icon from './Icon.jsx'
import MetricCard from './MetricCard.jsx'
import PrescriptionDetailModal from './PrescriptionDetailModal.jsx'
import PrescriptionModal from './PrescriptionModal.jsx'
import PrescriptionPrintSheet from './PrescriptionPrintSheet.jsx'

function getStatusClass(statut) {
  if (statut === 'Active') return 'status-terminee'
  if (statut === 'À renouveler') return 'status-en-cours'
  return 'status-a-venir'
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
}

function matchesPrefixFields(fields, query) {
  const normalizedQuery = normalizeText(query).trim()
  if (!normalizedQuery) return true

  const normalizedFields = fields.map(normalizeText).filter(Boolean)
  if (normalizedFields.some((field) => field.startsWith(normalizedQuery))) {
    return true
  }

  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean)
  const fieldWords = normalizedFields.flatMap((field) =>
    field.split(/[\s.,'’/-]+/).filter((word) => word && word !== 'dr'),
  )

  return queryTokens.every((token) =>
    fieldWords.some((word) => word.startsWith(token)),
  )
}

function matchesPatientQuery(consultation, consultationId, query) {
  return matchesPrefixFields(
    [consultation?.patientName, consultation?.patientId, consultationId],
    query,
  )
}

function Prescriptions({
  prescriptions,
  consultations,
  onAddPrescription,
  onUpdatePrescription,
  onDeletePrescription,
  formattedDate,
}) {
  const [patientFilter, setPatientFilter] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingPrescription, setEditingPrescription] = useState(null)
  const [viewingPrescription, setViewingPrescription] = useState(null)
  const [deletingPrescription, setDeletingPrescription] = useState(null)
  const [printingPrescription, setPrintingPrescription] = useState(null)
  const [feedback, setFeedback] = useState('')

  const consultationsMap = useMemo(
    () => new Map(consultations.map((item) => [item.id, item])),
    [consultations],
  )

  useEffect(() => {
    if (!printingPrescription) return undefined

    const handleAfterPrint = () => {
      setPrintingPrescription(null)
    }

    window.addEventListener('afterprint', handleAfterPrint)
    const frameId = window.requestAnimationFrame(() => {
      window.print()
    })

    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('afterprint', handleAfterPrint)
    }
  }, [printingPrescription])

  const stats = useMemo(() => {
    const activeCount = prescriptions.filter((item) => item.statut === 'Active').length
    const renewCount = prescriptions.filter((item) => item.statut === 'À renouveler').length
    const linkedConsultations = new Set(prescriptions.map((item) => item.consultationId)).size

    return [
      {
        label: 'Total prescriptions',
        value: String(prescriptions.length),
        note: 'ordonnances enregistrées',
        icon: 'prescriptions',
        tone: 'peach',
        trend: `${activeCount} active${activeCount > 1 ? 's' : ''}`,
      },
      {
        label: 'Traitements actifs',
        value: String(activeCount),
        note: 'en cours de suivi',
        icon: 'valider',
        tone: 'mint',
        trend: 'Suivi actif',
      },
      {
        label: 'À renouveler',
        value: String(renewCount),
        note: 'validation médecin requise',
        icon: 'alerte',
        tone: 'lavender',
        trend: renewCount > 0 ? 'Attention' : 'À jour',
      },
      {
        label: 'Consultations liées',
        value: String(linkedConsultations),
        note: `sur ${consultations.length} consultations`,
        icon: 'consultations',
        tone: 'blue',
        trend: 'Reliées',
      },
    ]
  }, [prescriptions, consultations.length])

  const normalizedPatientFilter = patientFilter.trim()

  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter((prescription) => {
      if (selectedStatus !== 'all' && prescription.statut !== selectedStatus) {
        return false
      }

      const consultation = consultationsMap.get(prescription.consultationId)

      if (normalizedPatientFilter) {
        if (
          !matchesPatientQuery(
            consultation,
            prescription.consultationId,
            normalizedPatientFilter,
          )
        ) {
          return false
        }
      }

      return true
    })
  }, [prescriptions, selectedStatus, normalizedPatientFilter, consultationsMap])

  const showFeedback = (message) => {
    setFeedback(message)
  }

  const handleOpenCreate = () => {
    setEditingPrescription(null)
    setIsFormOpen(true)
  }

  const handleOpenEdit = (prescription) => {
    setViewingPrescription(null)
    setEditingPrescription(prescription)
    setIsFormOpen(true)
  }

  const handlePrint = (prescription) => {
    setPrintingPrescription(prescription)
  }

  const handleSave = (payload) => {
    if (editingPrescription) {
      onUpdatePrescription(editingPrescription.id, payload)
      showFeedback(`Prescription ${editingPrescription.id} mise à jour avec succès.`)
    } else {
      const created = onAddPrescription(payload)
      showFeedback(`Prescription ${created.id} ajoutée avec succès.`)
    }
    setIsFormOpen(false)
    setEditingPrescription(null)
  }

  const handleConfirmDelete = () => {
    if (!deletingPrescription) return
    onDeletePrescription(deletingPrescription.id)
    showFeedback(`Prescription ${deletingPrescription.id} supprimée.`)
    if (viewingPrescription?.id === deletingPrescription.id) {
      setViewingPrescription(null)
    }
    setDeletingPrescription(null)
  }

  const hasActiveFilters = Boolean(normalizedPatientFilter) || selectedStatus !== 'all'

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="date-line">
            <span className="date-indicator" />
            {formattedDate}
          </div>
          <h1>
            Prescriptions <span className="heading-period">.</span>
          </h1>
          <p className="page-subtitle">
            Consultez, ajoutez, modifiez, imprimez et supprimez les prescriptions liées aux
            consultations.
          </p>
        </div>
        <button className="btn btn-primary" type="button" onClick={handleOpenCreate}>
          <Icon name="plus" size={16} />
          Nouvelle prescription
        </button>
      </div>

      {feedback && (
        <div className="feedback-banner" role="status">
          <div className="feedback-banner-content">
            <span className="feedback-icon">
              <Icon name="valider" size={15} />
            </span>
            <span>{feedback}</span>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Fermer la notification"
            onClick={() => setFeedback('')}
          >
            <Icon name="fermer" size={15} />
          </button>
        </div>
      )}

      <section aria-labelledby="prescriptions-stats-title" className="overview-section">
        <div className="section-heading">
          <div>
            <h2 id="prescriptions-stats-title">Suivi des ordonnances</h2>
            <p>Synthèse en temps réel des prescriptions liées aux consultations</p>
          </div>
        </div>
        <div className="metrics-grid">
          {stats.map((metric) => (
            <MetricCard key={metric.label} {...metric} />
          ))}
        </div>
      </section>

      <section className="panel prescriptions-panel" aria-labelledby="prescriptions-list-title">
        <div className="panel-header prescriptions-panel-header">
          <div>
            <div className="eyebrow">GESTION DES PRESCRIPTIONS</div>
            <h2 id="prescriptions-list-title">Liste des prescriptions</h2>
          </div>

          <div className="prescriptions-filters">
            <label className="filter-search-wrap">
              <Icon name="recherche" size={15} />
              <input
                type="text"
                value={patientFilter}
                onChange={(event) => setPatientFilter(event.target.value)}
                placeholder="Nom du patient, ID ou consultation..."
                aria-label="Filtrer par nom du patient, identifiant ou consultation"
              />
              {patientFilter && (
                <button
                  className="input-clear-btn"
                  type="button"
                  aria-label="Effacer la recherche patient"
                  onClick={() => setPatientFilter('')}
                >
                  <Icon name="fermer" size={12} />
                </button>
              )}
            </label>

            <label className="filter-select-wrap">
              <Icon name="filtre" size={15} />
              <select
                aria-label="Filtrer par statut"
                value={selectedStatus}
                onChange={(event) => setSelectedStatus(event.target.value)}
              >
                <option value="all">Tous les statuts</option>
                {PRESCRIPTION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            {(patientFilter || selectedStatus !== 'all') && (
              <button
                className="text-button reset-filter-btn"
                type="button"
                onClick={() => {
                  setPatientFilter('')
                  setSelectedStatus('all')
                }}
              >
                Réinitialiser
              </button>
            )}
          </div>
        </div>

        <div className="table-scroll">
          <table className="consultations-table prescriptions-table">
            <thead>
              <tr>
                <th scope="col">Médicament</th>
                <th scope="col">Consultation liée</th>
                <th scope="col">Posologie & durée</th>
                <th scope="col">Date</th>
                <th scope="col">Statut</th>
                <th scope="col" className="actions-col">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredPrescriptions.map((prescription) => {
                const consultation = consultationsMap.get(prescription.consultationId)
                return (
                  <tr key={prescription.id}>
                    <td>
                      <div className="medication-cell">
                        <strong>{prescription.medicament}</strong>
                        <small>{prescription.id}</small>
                      </div>
                    </td>
                    <td>
                      <div className="patient-cell">
                        <span
                          className={`patient-avatar avatar-${consultation?.tone || 'blue'}`}
                        >
                          {consultation?.initials || 'CS'}
                        </span>
                        <span className="patient-info">
                          <strong>{consultation?.patientName || 'Patient inconnu'}</strong>
                          <small>
                            {prescription.consultationId} · {consultation?.doctor || '—'}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td className="posologie-cell">
                      <div className="posologie-text" title={prescription.posologie}>
                        {prescription.posologie}
                      </div>
                      <small className="posologie-duree">Durée : {prescription.duree}</small>
                    </td>
                    <td className="appointment-date">
                      {formatPrescriptionDate(prescription.datePrescription)}
                    </td>
                    <td>
                      <span className={`status ${getStatusClass(prescription.statut)}`}>
                        <span />
                        {prescription.statut}
                      </span>
                    </td>
                    <td className="actions-col">
                      <div className="row-actions">
                        <button
                          className="row-action-btn"
                          type="button"
                          title="Consulter les détails"
                          aria-label={`Consulter ${prescription.medicament}`}
                          onClick={() => setViewingPrescription(prescription)}
                        >
                          <Icon name="oeil" size={15} />
                        </button>
                        <button
                          className="row-action-btn"
                          type="button"
                          title="Imprimer la prescription"
                          aria-label={`Imprimer ${prescription.medicament}`}
                          onClick={() => handlePrint(prescription)}
                        >
                          <Icon name="imprimer" size={15} />
                        </button>
                        <button
                          className="row-action-btn"
                          type="button"
                          title="Modifier la prescription"
                          aria-label={`Modifier ${prescription.medicament}`}
                          onClick={() => handleOpenEdit(prescription)}
                        >
                          <Icon name="editer" size={15} />
                        </button>
                        <button
                          className="row-action-btn is-danger"
                          type="button"
                          title="Supprimer la prescription"
                          aria-label={`Supprimer ${prescription.medicament}`}
                          onClick={() => setDeletingPrescription(prescription)}
                        >
                          <Icon name="supprimer" size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filteredPrescriptions.length === 0 && (
            <div className="empty-search">
              {hasActiveFilters
                ? 'Aucune prescription ne correspond aux critères saisis.'
                : 'Aucune prescription enregistrée pour le moment.'}
            </div>
          )}
        </div>

        <div className="table-footer">
          <span>
            {filteredPrescriptions.length} prescription
            {filteredPrescriptions.length > 1 ? 's' : ''}
            {hasActiveFilters ? ' trouvée' : ' affichée'}
            {filteredPrescriptions.length > 1 ? 's' : ''}
          </span>
          <span className="table-footer-date">
            Synchronisation locale active · Prêt pour l’API
          </span>
        </div>
      </section>

      {isFormOpen && (
        <PrescriptionModal
          prescription={editingPrescription}
          consultations={consultations}
          onSave={handleSave}
          onClose={() => {
            setIsFormOpen(false)
            setEditingPrescription(null)
          }}
        />
      )}

      {viewingPrescription && (
        <PrescriptionDetailModal
          prescription={viewingPrescription}
          consultation={consultationsMap.get(viewingPrescription.consultationId)}
          onPrint={handlePrint}
          onEdit={handleOpenEdit}
          onDelete={(item) => {
            setViewingPrescription(null)
            setDeletingPrescription(item)
          }}
          onClose={() => setViewingPrescription(null)}
        />
      )}

      {deletingPrescription && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-prescription-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDeletingPrescription(null)
          }}
        >
          <div className="modal-card modal-card-compact">
            <div className="modal-header">
              <div>
                <div className="eyebrow">CONFIRMATION DE SUPPRESSION</div>
                <h2 id="delete-prescription-title">Supprimer cette prescription ?</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                aria-label="Fermer la confirmation"
                onClick={() => setDeletingPrescription(null)}
              >
                <Icon name="fermer" size={18} />
              </button>
            </div>
            <p className="confirm-text">
              Vous êtes sur le point de supprimer la prescription{' '}
              <strong>{deletingPrescription.id}</strong> ({deletingPrescription.medicament}) liée à
              la consultation <strong>{deletingPrescription.consultationId}</strong>. Cette action
              est irréversible.
            </p>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => setDeletingPrescription(null)}
              >
                Annuler
              </button>
              <button className="btn btn-danger" type="button" onClick={handleConfirmDelete}>
                <Icon name="supprimer" size={15} />
                Supprimer définitivement
              </button>
            </div>
          </div>
        </div>
      )}

      <PrescriptionPrintSheet
        prescription={printingPrescription}
        consultation={
          printingPrescription ? consultationsMap.get(printingPrescription.consultationId) : null
        }
      />
    </>
  )
}

export default Prescriptions

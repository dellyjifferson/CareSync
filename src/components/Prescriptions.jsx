import { useEffect, useMemo, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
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

  const queryTokens = normalizedQuery.split(/[\s.,'’()/-]+/).filter(Boolean)
  if (queryTokens.length === 0) return false

  const fieldWords = normalizedFields.flatMap((field) =>
    field.split(/[\s.,'’()/-]+/).filter((word) => word && word !== 'dr'),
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
  const { notify, confirm } = usePopup()
  const [patientFilter, setPatientFilter] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingPrescription, setEditingPrescription] = useState(null)
  const [viewingPrescription, setViewingPrescription] = useState(null)
  const [printingPrescription, setPrintingPrescription] = useState(null)

  const consultationsMap = useMemo(
    () => new Map(consultations.map((item) => [item.id, item])),
    [consultations],
  )

  useEffect(() => {
    if (!printingPrescription) return undefined

    const currentPrint = printingPrescription
    const handleAfterPrint = () => {
      setPrintingPrescription(null)
      notify({
        tone: 'info',
        icon: 'imprimer',
        title: 'Impression préparée',
        message: `L’ordonnance ${currentPrint.id} (${currentPrint.medicament}) a été envoyée à l’impression.`,
      })
    }

    window.addEventListener('afterprint', handleAfterPrint)
    const frameId = window.requestAnimationFrame(() => {
      window.print()
    })

    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('afterprint', handleAfterPrint)
    }
  }, [printingPrescription, notify])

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
      notify({
        tone: 'success',
        title: 'Prescription mise à jour',
        message: `${payload.medicament} (${editingPrescription.id}) a été enregistrée.`,
      })
    } else {
      const created = onAddPrescription(payload)
      notify({
        tone: 'success',
        title: 'Prescription enregistrée',
        message: `${created.medicament} (${created.id}) a été ajoutée.`,
      })
    }
    setIsFormOpen(false)
    setEditingPrescription(null)
  }

  const handleRequestDelete = async (prescription) => {
    const consultation = consultationsMap.get(prescription.consultationId)
    const confirmed = await confirm({
      eyebrow: 'CONFIRMATION DE SUPPRESSION',
      title: 'Supprimer cette prescription ?',
      message: `Cette action est irréversible. La prescription liée à la consultation ${prescription.consultationId} sera définitivement retirée.`,
      details: `${prescription.id} · ${prescription.medicament}${
        consultation?.patientName ? ` · ${consultation.patientName}` : ''
      }`,
      confirmLabel: 'Supprimer définitivement',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'supprimer',
    })
    if (!confirmed) return

    onDeletePrescription(prescription.id)
    if (viewingPrescription?.id === prescription.id) {
      setViewingPrescription(null)
    }
    notify({
      tone: 'warning',
      icon: 'supprimer',
      title: 'Prescription supprimée',
      message: `La prescription ${prescription.id} (${prescription.medicament}) a été supprimée.`,
    })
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
                  notify({
                    tone: 'info',
                    icon: 'filtre',
                    title: 'Filtres réinitialisés',
                    message: 'Toutes les prescriptions sont de nouveau affichées.',
                    record: false,
                  })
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
                          onClick={() => handleRequestDelete(prescription)}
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
          onDelete={handleRequestDelete}
          onClose={() => setViewingPrescription(null)}
        />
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

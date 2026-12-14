import { useEffect, useMemo, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import {
  PRESCRIPTION_STATUSES,
  formatPrescriptionDate,
} from '../data/prescriptionsData.js'
import Icon from './Icon.jsx'
import Pagination from './Pagination.jsx'
import PrescriptionDetailModal from './PrescriptionDetailModal.jsx'
import PrescriptionModal from './PrescriptionModal.jsx'
import PrescriptionPrintSheet from './PrescriptionPrintSheet.jsx'
import StatusBadge from './StatusBadge.jsx'

const PAGE_SIZE = 6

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
  const [currentPage, setCurrentPage] = useState(1)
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

  const summary = useMemo(() => {
    const activeCount = prescriptions.filter((item) => item.statut === 'Active').length
    const renewCount = prescriptions.filter((item) => item.statut === 'À renouveler').length
    const linkedConsultations = new Set(prescriptions.map((item) => item.consultationId)).size

    return {
      total: prescriptions.length,
      activeCount,
      renewCount,
      linkedConsultations,
    }
  }, [prescriptions])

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

  const totalPages = Math.max(1, Math.ceil(filteredPrescriptions.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedPrescriptions = filteredPrescriptions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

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
    setCurrentPage(1)
  }

  const handleRequestDelete = async (prescription) => {
    const consultation = consultationsMap.get(prescription.consultationId)
    const confirmed = await confirm({
      eyebrow: 'Confirmation de suppression',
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
          <h1>Prescriptions</h1>
          <p className="page-subtitle">
            Rédigez, suivez, modifiez et imprimez les ordonnances liées aux consultations.
          </p>
        </div>
        <button className="btn btn-primary" type="button" onClick={handleOpenCreate}>
          <Icon name="plus" size={16} />
          Nouvelle prescription
        </button>
      </div>

      <div className="summary-bar" aria-label="Synthèse des ordonnances">
        <div className="summary-metric">
          <strong>{summary.total}</strong>
          <span>ordonnances enregistrées</span>
        </div>
        <div className="summary-metric">
          <strong>{summary.activeCount}</strong>
          <span>traitements actifs</span>
        </div>
        <div className="summary-metric">
          <strong>{summary.renewCount}</strong>
          <span>à renouveler</span>
        </div>
        <div className="summary-metric">
          <strong>{summary.linkedConsultations}</strong>
          <span>consultations associées</span>
        </div>
      </div>

      <section className="panel panel-flush" aria-labelledby="prescriptions-list-title">
        <div className="panel-header">
          <div>
            <div className="eyebrow">Suivi pharmaceutique</div>
            <h2 id="prescriptions-list-title">Liste des prescriptions</h2>
          </div>

          <div className="filters-toolbar">
            <label className="filter-search-wrap">
              <Icon name="recherche" size={16} />
              <input
                type="text"
                value={patientFilter}
                onChange={(event) => {
                  setPatientFilter(event.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Patient, ID ou consultation..."
                aria-label="Filtrer par nom du patient, identifiant ou consultation"
              />
              {patientFilter && (
                <button
                  className="input-clear-btn"
                  type="button"
                  aria-label="Effacer la recherche patient"
                  onClick={() => {
                    setPatientFilter('')
                    setCurrentPage(1)
                  }}
                >
                  <Icon name="fermer" size={13} />
                </button>
              )}
            </label>

            <label className="filter-select-wrap">
              <Icon name="filtre" size={16} />
              <select
                aria-label="Filtrer par statut"
                value={selectedStatus}
                onChange={(event) => {
                  setSelectedStatus(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="all">Tous les statuts</option>
                {PRESCRIPTION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <button
              className="text-button"
              type="button"
              disabled={!hasActiveFilters}
              onClick={() => {
                setPatientFilter('')
                setSelectedStatus('all')
                setCurrentPage(1)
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
          </div>
        </div>

        <div className="table-scroll">
          <table className="sih-table">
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
              {paginatedPrescriptions.map((prescription) => {
                const consultation = consultationsMap.get(prescription.consultationId)
                return (
                  <tr key={prescription.id}>
                    <td>
                      <div className="cell-primary">{prescription.medicament}</div>
                      <span className="cell-secondary">{prescription.id}</span>
                    </td>
                    <td>
                      <div className="patient-cell">
                        <span className="patient-avatar">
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
                    <td className="table-cell-wrap">
                      <div className="cell-primary" title={prescription.posologie}>
                        {prescription.posologie}
                      </div>
                      <span className="cell-secondary">Durée : {prescription.duree}</span>
                    </td>
                    <td className="appointment-date">
                      {formatPrescriptionDate(prescription.datePrescription)}
                    </td>
                    <td>
                      <StatusBadge label={prescription.statut} />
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
                          <Icon name="oeil" size={16} />
                        </button>
                        <button
                          className="row-action-btn"
                          type="button"
                          title="Imprimer la prescription"
                          aria-label={`Imprimer ${prescription.medicament}`}
                          onClick={() => handlePrint(prescription)}
                        >
                          <Icon name="imprimer" size={16} />
                        </button>
                        <button
                          className="row-action-btn"
                          type="button"
                          title="Modifier la prescription"
                          aria-label={`Modifier ${prescription.medicament}`}
                          onClick={() => handleOpenEdit(prescription)}
                        >
                          <Icon name="editer" size={16} />
                        </button>
                        <button
                          className="row-action-btn is-danger"
                          type="button"
                          title="Supprimer la prescription"
                          aria-label={`Supprimer ${prescription.medicament}`}
                          onClick={() => handleRequestDelete(prescription)}
                        >
                          <Icon name="supprimer" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filteredPrescriptions.length === 0 && (
            <div className="empty-state-box">
              <p>
                {hasActiveFilters
                  ? 'Aucune prescription ne correspond aux critères saisis.'
                  : 'Aucune prescription enregistrée pour le moment.'}
              </p>
            </div>
          )}
        </div>

        <div className="table-footer">
          <span>
            {filteredPrescriptions.length} prescription
            {filteredPrescriptions.length > 1 ? 's' : ''}
            {hasActiveFilters ? ` sur ${prescriptions.length}` : ''}
          </span>
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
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

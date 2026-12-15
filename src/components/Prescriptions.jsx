import { useEffect, useMemo, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { getConsultations, mapConsultationRecord } from '../api/consultationApi.js'
import {
  createPrescription,
  deletePrescription,
  getPrescriptions,
  updatePrescription,
} from '../api/prescriptionApi.js'
import { formatPrescriptionDate } from '../data/prescriptionsData.js'
import { canManageRecords } from '../data/usersData.js'
import Icon from './Icon.jsx'
import Pagination from './Pagination.jsx'
import PrescriptionDetailModal from './PrescriptionDetailModal.jsx'
import PrescriptionModal from './PrescriptionModal.jsx'
import PrescriptionPrintSheet from './PrescriptionPrintSheet.jsx'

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

function Prescriptions({ currentUser, formattedDate }) {
  const { notify, confirm } = usePopup()
  const canManagePrescriptions = canManageRecords(currentUser)
  const [prescriptions, setPrescriptions] = useState([])
  const [consultations, setConsultations] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadCount, setReloadCount] = useState(0)
  const [patientFilter, setPatientFilter] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingPrescription, setEditingPrescription] = useState(null)
  const [viewingPrescription, setViewingPrescription] = useState(null)
  const [printingPrescription, setPrintingPrescription] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    Promise.allSettled([
      getPrescriptions(controller.signal),
      getConsultations(controller.signal),
    ]).then(([prescriptionResult, consultationResult]) => {
      if (controller.signal.aborted) return

      const errors = []
      if (prescriptionResult.status === 'fulfilled') {
        const duplicateCounts = new Map()
        prescriptionResult.value.forEach((record) => {
          const key = `${record.no_consultation}\u0000${record.prescription}`
          duplicateCounts.set(key, (duplicateCounts.get(key) || 0) + 1)
        })
        const occurrences = new Map()
        setPrescriptions(
          prescriptionResult.value.map((record) => {
            const key = `${record.no_consultation}\u0000${record.prescription}`
            const occurrence = (occurrences.get(key) || 0) + 1
            occurrences.set(key, occurrence)
            return {
              id: `${record.no_consultation}:${encodeURIComponent(record.prescription)}:${occurrence}`,
              consultationId: String(record.no_consultation),
              texte: record.prescription,
              duplicateCount: duplicateCounts.get(key),
            }
          }),
        )
      } else {
        setPrescriptions([])
        errors.push(`Prescriptions : ${prescriptionResult.reason.message}`)
      }

      if (consultationResult.status === 'fulfilled') {
        setConsultations(consultationResult.value.map((record) => mapConsultationRecord(record)))
      } else {
        setConsultations([])
        errors.push(`Consultations : ${consultationResult.reason.message}`)
      }

      setLoadError(errors.join(' · '))
      setIsLoading(false)
    })

    return () => controller.abort()
  }, [reloadCount])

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
        message: `La prescription de la consultation #${currentPrint.consultationId} a été envoyée à l’impression.`,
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
    const linkedConsultations = new Set(prescriptions.map((item) => item.consultationId)).size

    return {
      total: prescriptions.length,
      linkedConsultations,
    }
  }, [prescriptions])

  const normalizedPatientFilter = patientFilter.trim()

  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter((prescription) => {
      const consultation = consultationsMap.get(prescription.consultationId)

      if (normalizedPatientFilter) {
        if (
          !matchesPatientQuery(
            consultation,
            prescription.consultationId,
            normalizedPatientFilter,
          ) &&
          !matchesPrefixFields([prescription.texte], normalizedPatientFilter)
        ) {
          return false
        }
      }

      return true
    })
  }, [prescriptions, normalizedPatientFilter, consultationsMap])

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
    if (!canManagePrescriptions) return
    if (prescription.duplicateCount > 1) {
      notify({
        tone: 'error',
        title: 'Modification indisponible',
        message:
          'L’API ne fournit pas d’identifiant unique pour des prescriptions identiques; supprimez-les puis recréez l’entrée souhaitée.',
      })
      return
    }
    setViewingPrescription(null)
    setEditingPrescription(prescription)
    setIsFormOpen(true)
  }

  const handlePrint = (prescription) => {
    setPrintingPrescription(prescription)
  }

  const handleSave = async (payload) => {
    if (editingPrescription && !canManagePrescriptions) {
      throw new Error('Seul un administrateur peut modifier une prescription.')
    }
    const duplicate = prescriptions.some(
      (item) =>
        item.consultationId === payload.consultationId &&
        item.texte === payload.texte &&
        item.id !== editingPrescription?.id,
    )
    if (duplicate) {
      throw new Error(
        'Une prescription identique existe déjà pour cette consultation. Modifiez le texte ou choisissez une autre consultation.',
      )
    }

    if (editingPrescription) {
      await updatePrescription(
        editingPrescription.consultationId,
        editingPrescription.texte,
        payload.texte,
      )
      notify({
        tone: 'success',
        title: 'Prescription mise à jour',
        message: `La prescription de la consultation #${editingPrescription.consultationId} a été modifiée.`,
      })
    } else {
      await createPrescription({
        no_consultation: Number(payload.consultationId),
        prescription: payload.texte,
      })
      notify({
        tone: 'success',
        title: 'Prescription enregistrée',
        message: `La prescription de la consultation #${payload.consultationId} a été ajoutée.`,
      })
    }
    setLoadError('')
    setIsLoading(true)
    setReloadCount((count) => count + 1)
    setIsFormOpen(false)
    setEditingPrescription(null)
    setCurrentPage(1)
  }

  const handleRequestDelete = async (prescription) => {
    if (!canManagePrescriptions) return
    const consultation = consultationsMap.get(prescription.consultationId)
    const confirmed = await confirm({
      eyebrow: 'Confirmation de suppression',
      title: 'Supprimer cette prescription ?',
      message: prescription.duplicateCount > 1
        ? `Cette action est irréversible. L’API ne distingue pas les doublons identiques : les ${prescription.duplicateCount} occurrences seront supprimées ensemble.`
        : 'Cette action est irréversible. La prescription sera définitivement retirée.',
      details: `Consultation #${prescription.consultationId}${
        consultation?.patientName ? ` · ${consultation.patientName}` : ''
      }`,
      confirmLabel: 'Supprimer définitivement',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'supprimer',
    })
    if (!confirmed) return

    try {
      await deletePrescription(prescription.consultationId, prescription.texte)
      setLoadError('')
      setIsLoading(true)
      setReloadCount((count) => count + 1)
      if (viewingPrescription?.id === prescription.id) {
        setViewingPrescription(null)
      }
      notify({
        tone: 'success',
        icon: 'supprimer',
        title: 'Prescription supprimée',
        message: prescription.duplicateCount > 1
          ? `${prescription.duplicateCount} prescriptions identiques ont été supprimées.`
          : `La prescription de la consultation #${prescription.consultationId} a été supprimée.`,
      })
    } catch (error) {
      setLoadError(error.message)
      notify({
        tone: 'error',
        title: 'Suppression impossible',
        message: error.message,
      })
    }
  }

  const hasActiveFilters = Boolean(normalizedPatientFilter)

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
            Prescriptions enregistrées dans la base et rattachées à une consultation.
          </p>
        </div>
        <button
          className="btn btn-primary"
          type="button"
          onClick={handleOpenCreate}
          disabled={isLoading || consultations.length === 0}
        >
          <Icon name="plus" size={16} />
          Nouvelle prescription
        </button>
      </div>

      {loadError && (
        <div className="module-error-banner" role="alert">
          <div className="module-error-banner-text">
            <Icon name="alerte" size={16} />
            <span>Impossible de charger ou modifier les données : {loadError}</span>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            type="button"
            disabled={isLoading}
            onClick={() => {
              setLoadError('')
              setIsLoading(true)
              setReloadCount((count) => count + 1)
            }}
          >
            Réessayer
          </button>
        </div>
      )}

      {!isLoading && !loadError && consultations.length === 0 && (
        <div className="module-error-banner" role="status">
          Aucune consultation n’est enregistrée dans la base. Ajoutez une consultation avant de
          créer une prescription.
        </div>
      )}

      <div className="summary-bar" aria-label="Synthèse des ordonnances">
        <div className="summary-metric">
          <strong>{summary.total}</strong>
          <span>prescriptions enregistrées</span>
        </div>
        <div className="summary-metric">
          <strong>{summary.linkedConsultations}</strong>
          <span>consultations associées</span>
        </div>
      </div>

      <section className="panel panel-flush" aria-labelledby="prescriptions-list-title">
        <div className="panel-header">
          <div>
            <div className="eyebrow">Base de données</div>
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

            <button
              className="text-button"
              type="button"
              disabled={!hasActiveFilters}
              onClick={() => {
                setPatientFilter('')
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
                <th scope="col">Prescription</th>
                <th scope="col">Consultation liée</th>
                <th scope="col">Date de consultation</th>
                <th scope="col" className="actions-col">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {!isLoading && paginatedPrescriptions.map((prescription) => {
                const consultation = consultationsMap.get(prescription.consultationId)
                return (
                  <tr key={prescription.id}>
                    <td>
                      <div className="cell-primary">{prescription.texte}</div>
                      <span className="cell-secondary">
                        {prescription.texte.length}/250 caractères
                      </span>
                    </td>
                    <td>
                      <div className="patient-cell">
                        <span className="patient-avatar">
                          {consultation?.initials || 'CS'}
                        </span>
                        <span className="patient-info">
                          <strong>{consultation?.patientName || 'Patient inconnu'}</strong>
                          <small>
                            Consultation #{prescription.consultationId} · {consultation?.doctor || '—'}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td className="appointment-date">
                      {formatPrescriptionDate(consultation?.dateIso)}
                    </td>
                    <td className="actions-col">
                      <div className="row-actions">
                        <button
                          className="row-action-btn"
                          type="button"
                          title="Consulter les détails"
                          aria-label={`Consulter la prescription pour la consultation ${prescription.consultationId}`}
                          onClick={() => setViewingPrescription(prescription)}
                        >
                          <Icon name="oeil" size={16} />
                        </button>
                        <button
                          className="row-action-btn"
                          type="button"
                          title="Imprimer la prescription"
                          aria-label={`Imprimer la prescription pour la consultation ${prescription.consultationId}`}
                          onClick={() => handlePrint(prescription)}
                        >
                          <Icon name="imprimer" size={16} />
                        </button>
                        {canManagePrescriptions && (
                          <>
                            <button
                              className="row-action-btn"
                              type="button"
                              title="Modifier la prescription"
                              aria-label={`Modifier la prescription pour la consultation ${prescription.consultationId}`}
                              disabled={prescription.duplicateCount > 1}
                              onClick={() => handleOpenEdit(prescription)}
                            >
                              <Icon name="editer" size={16} />
                            </button>
                            <button
                              className="row-action-btn is-danger"
                              type="button"
                              title="Supprimer la prescription"
                              aria-label={`Supprimer la prescription pour la consultation ${prescription.consultationId}`}
                              onClick={() => handleRequestDelete(prescription)}
                            >
                              <Icon name="supprimer" size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {isLoading && (
            <div className="module-loading-state" role="status" aria-live="polite">
              <div className="loading-row-skeleton" />
              <div className="loading-row-skeleton" />
              <div className="loading-row-skeleton" />
            </div>
          )}

          {!isLoading && !loadError && filteredPrescriptions.length === 0 && (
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
          onEdit={canManagePrescriptions ? handleOpenEdit : undefined}
          onDelete={canManagePrescriptions ? handleRequestDelete : undefined}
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

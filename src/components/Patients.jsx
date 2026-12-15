import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import {
  createConsultation,
  toApiConsultationPayload,
} from '../api/consultationApi.js'
import { getDoctors } from '../api/doctorApi.js'
import { getToneForId } from '../data/consultationsData.js'
import { canManageRecords, getInitials } from '../data/usersData.js'
import Icon from './Icon.jsx'
import Pagination from './Pagination.jsx'
import ConsultationModal from './ConsultationModal.jsx'
import PatientDetailModal from './PatientDetailModal.jsx'
import PatientFormModal from './PatientFormModal.jsx'
import { deletePatient, getPatients } from '../api/patientApi.js'

const PAGE_SIZE = 6

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
}

function formatPatientDate(value) {
  if (!value) return '—'
  const datePart = value.slice(0, 10)
  const match = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return value

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function Patients({ currentUser, formattedDate }) {
  const { confirm, notify } = usePopup()
  const canManagePatients = canManageRecords(currentUser)
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('default')
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadCount, setReloadCount] = useState(0)
  const [selectedPatientId, setSelectedPatientId] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [patientBeingEdited, setPatientBeingEdited] = useState(null)
  const [deletingPatientId, setDeletingPatientId] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [consultationPatientId, setConsultationPatientId] = useState(null)
  const [consultationDoctors, setConsultationDoctors] = useState([])
  const [isLoadingConsultationDoctors, setIsLoadingConsultationDoctors] = useState(false)
  const consultationDoctorsRequestRef = useRef(null)
  const closePatientDetail = useCallback(() => setSelectedPatientId(null), [])

  useEffect(() => {
    return () => consultationDoctorsRequestRef.current?.abort()
  }, [])

  const closePatientForm = () => {
    setIsFormOpen(false)
    setPatientBeingEdited(null)
  }

  const handlePatientSaved = () => {
    closePatientForm()
    setSearch('')
    setCurrentPage(1)
    setIsLoading(true)
    setError('')
    setPatients([])
    setReloadCount((count) => count + 1)
  }

  const handleEditPatient = (patient) => {
    if (!canManagePatients) return
    setSelectedPatientId(null)
    setDeleteError('')
    setPatientBeingEdited(patient)
    setIsFormOpen(true)
  }

  const handleDeletePatient = async (patient) => {
    if (!canManagePatients) return
    setDeleteError('')
    const patientName = [patient.Prenom, patient.Nom].filter(Boolean).join(' ')
    const confirmed = await confirm({
      eyebrow: 'Confirmation de suppression',
      title: 'Supprimer ce dossier patient ?',
      message:
        'Cette action est irréversible. Une consultation liée peut empêcher la suppression; aucune consultation ne sera supprimée automatiquement.',
      details: `${patientName || 'Patient'} · #${patient.Id_Patient}`,
      confirmLabel: 'Supprimer le dossier',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'supprimer',
    })
    if (!confirmed) return

    setDeletingPatientId(patient.Id_Patient)
    try {
      await deletePatient(patient.Id_Patient)
      setSelectedPatientId(null)
      setDeleteError('')
      setIsLoading(true)
      setError('')
      setPatients([])
      setReloadCount((count) => count + 1)
      notify({
        tone: 'success',
        icon: 'supprimer',
        title: 'Patient supprimé',
        message: `La fiche de ${patientName || `#${patient.Id_Patient}`} a été supprimée.`,
      })
    } catch (requestError) {
      const message =
        requestError.status === 500
          ? 'Suppression refusée par le serveur (HTTP 500). La fiche peut être liée à une consultation; aucune suppression automatique des éléments liés n’a été effectuée.'
          : requestError.status === 404
            ? 'Cette fiche patient est introuvable (HTTP 404). Actualisez la liste.'
            : requestError.message
      setDeleteError(message)
      notify({
        tone: 'error',
        title: 'Suppression impossible',
        message,
      })
    } finally {
      setDeletingPatientId(null)
    }
  }

  const handleOpenCreateConsultation = async (patient) => {
    if (isLoadingConsultationDoctors) return

    const controller = new AbortController()
    consultationDoctorsRequestRef.current = controller
    setIsLoadingConsultationDoctors(true)
    try {
      const doctors = await getDoctors(controller.signal)
      if (controller.signal.aborted) return
      setConsultationDoctors(doctors)
      setConsultationPatientId(String(patient.Id_Patient))
    } catch (requestError) {
      if (controller.signal.aborted) return
      notify({
        tone: 'error',
        title: 'Impossible de préparer la consultation',
        message: requestError.message,
      })
    } finally {
      if (!controller.signal.aborted) {
        consultationDoctorsRequestRef.current = null
        setIsLoadingConsultationDoctors(false)
      }
    }
  }

  const handleSaveConsultation = async (payload) => {
    const savedConsultation = await createConsultation(toApiConsultationPayload(payload))
    const patientName = payload.patientName || `patient #${payload.patientId}`

    setConsultationPatientId(null)
    notify({
      tone: 'success',
      title: 'Consultation enregistrée',
      message: `La consultation #${savedConsultation.no_Consultation} pour ${patientName} a été ajoutée.`,
    })
  }

  useEffect(() => {
    const controller = new AbortController()

    getPatients('', controller.signal)
      .then((result) => {
        setPatients(result)
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [reloadCount])

  const normalizedSearch = normalizeText(search).trim()
  const filteredPatients = useMemo(
    () =>
      patients.filter((patient) => {
        if (!normalizedSearch) return true
        const searchableValues = [
          patient.Id_Patient,
          patient.Nom,
          patient.Prenom,
          patient.Sexe,
          patient.Tel,
          patient.Adresse,
          patient.Email,
          patient.Date_enregistrement,
        ]
        return normalizeText(searchableValues.join(' ')).includes(normalizedSearch)
      }),
    [patients, normalizedSearch],
  )

  const totalPages = Math.max(1, Math.ceil(filteredPatients.length / PAGE_SIZE))
  const sortedPatients = useMemo(() => {
    if (sortBy === 'default') return filteredPatients

    return [...filteredPatients].sort((patientA, patientB) => {
      if (sortBy === 'name-asc' || sortBy === 'name-desc') {
        const nameA = [patientA.Prenom, patientA.Nom].filter(Boolean).join(' ')
        const nameB = [patientB.Prenom, patientB.Nom].filter(Boolean).join(' ')
        const comparison = nameA.localeCompare(nameB, 'fr', {
          sensitivity: 'base',
          numeric: true,
        })
        return sortBy === 'name-asc' ? comparison : -comparison
      }

      const dateA = String(patientA.Date_enregistrement || '').slice(0, 10)
      const dateB = String(patientB.Date_enregistrement || '').slice(0, 10)
      if (!dateA || !dateB) {
        if (!dateA && !dateB) return 0
        return dateA ? -1 : 1
      }
      const comparison = dateA.localeCompare(dateB)
      return sortBy === 'date-oldest' ? comparison : -comparison
    })
  }, [filteredPatients, sortBy])
  const safePage = Math.min(currentPage, totalPages)
  const paginatedPatients = sortedPatients.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )
  const hasFilters = Boolean(normalizedSearch)
  const hasActiveControls = hasFilters || sortBy !== 'default'
  const consultationPatients = useMemo(
    () =>
      patients.map((patient) => {
        const nom = [patient.Prenom, patient.Nom].filter(Boolean).join(' ')
        return {
          id: String(patient.Id_Patient),
          nom,
          initials: getInitials(nom),
          tone: getToneForId(patient.Id_Patient),
          telephone: patient.Tel || '',
          dossier: 'Fiche patient',
        }
      }),
    [patients],
  )
  const consultationPrefillPatient =
    consultationPatients.find((patient) => patient.id === consultationPatientId) || null

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="date-line">
            <span className="date-indicator" />
            {formattedDate}
          </div>
          <h1>Gestion des patients</h1>
          <p className="page-subtitle">
            Consultez le registre des patients et recherchez un dossier.
          </p>
        </div>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => {
            setPatientBeingEdited(null)
            setIsFormOpen(true)
          }}
        >
          <Icon name="plus" size={16} />
          Nouveau patient
        </button>
      </div>

      <section className="panel panel-flush" aria-labelledby="patients-list-title">
        <div className="panel-header">
          <div>
            <div className="eyebrow">Dossiers médicaux</div>
            <h2 id="patients-list-title">Liste des patients</h2>
          </div>

          <div className="filters-toolbar">
            <label className="filter-search-wrap">
              <Icon name="recherche" size={16} />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Nom, prénom, téléphone ou courriel..."
                aria-label="Rechercher un patient"
              />
              {search && (
                <button
                  className="input-clear-btn"
                  type="button"
                  aria-label="Effacer la recherche"
                  onClick={() => {
                    setSearch('')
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
                aria-label="Trier les patients"
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="default">Ordre actuel</option>
                <option value="name-asc">Nom (A à Z)</option>
                <option value="name-desc">Nom (Z à A)</option>
                <option value="date-newest">Enregistrement (plus récent)</option>
                <option value="date-oldest">Enregistrement (plus ancien)</option>
              </select>
            </label>

            <button
              className="text-button"
              type="button"
              disabled={!hasActiveControls}
              onClick={() => {
                setSearch('')
                setSortBy('default')
                setCurrentPage(1)
              }}
            >
              Réinitialiser
            </button>
          </div>
        </div>

        {error && (
          <div className="module-error-banner" role="alert">
            <span>{error}</span>
            <button
              className="btn btn-secondary btn-sm"
              type="button"
              onClick={() => {
                setIsLoading(true)
                setError('')
                setPatients([])
                setReloadCount((count) => count + 1)
              }}
            >
              Réessayer
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="module-loading-state" role="status" aria-label="Chargement des patients">
            <div className="loading-row-skeleton" />
            <div className="loading-row-skeleton" />
            <div className="loading-row-skeleton" />
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="sih-table">
                <thead>
                  <tr>
                    <th scope="col">Patient</th>
                    <th scope="col">Sexe</th>
                    <th scope="col">Téléphone</th>
                    <th scope="col">Courriel</th>
                    <th scope="col">Enregistrement</th>
                    <th scope="col" className="actions-col">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPatients.map((patient) => {
                    const patientName = [patient.Prenom, patient.Nom]
                      .filter(Boolean)
                      .join(' ')
                    return (
                      <tr key={patient.Id_Patient}>
                        <td>
                          <div className="patient-cell">
                            <span className="patient-avatar">
                              {getInitials(patientName)}
                            </span>
                            <span className="patient-info">
                              <strong>{patientName || 'Nom non renseigné'}</strong>
                              <small>#{patient.Id_Patient}</small>
                            </span>
                          </div>
                        </td>
                        <td>{patient.Sexe || '—'}</td>
                        <td>{patient.Tel || '—'}</td>
                        <td>{patient.Email || '—'}</td>
                        <td>{formatPatientDate(patient.Date_enregistrement)}</td>
                        <td className="actions-col">
                          <div className="row-actions">
                            <button
                              className="row-action-btn"
                              type="button"
                              title="Consulter la fiche patient"
                              aria-label={`Consulter la fiche de ${patientName || `patient ${patient.Id_Patient}`}`}
                              onClick={() => {
                                setDeleteError('')
                                setSelectedPatientId(patient.Id_Patient)
                              }}
                            >
                              <Icon name="oeil" size={16} />
                            </button>
                            {canManagePatients && (
                              <>
                                <button
                                  className="row-action-btn"
                                  type="button"
                                  title="Modifier la fiche patient"
                                  aria-label={`Modifier la fiche de ${patientName || `patient ${patient.Id_Patient}`}`}
                                  onClick={() => handleEditPatient(patient)}
                                >
                                  <Icon name="editer" size={16} />
                                </button>
                                <button
                                  className="row-action-btn is-danger"
                                  type="button"
                                  title="Supprimer la fiche patient"
                                  aria-label={`Supprimer la fiche de ${patientName || `patient ${patient.Id_Patient}`}`}
                                  disabled={deletingPatientId === patient.Id_Patient}
                                  onClick={() => handleDeletePatient(patient)}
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

              {filteredPatients.length === 0 && (
                <div className="empty-state-box">
                  <p>
                    {hasFilters
                      ? 'Aucun patient ne correspond aux critères saisis.'
                      : 'Aucun patient n’est enregistré.'}
                  </p>
                </div>
              )}
            </div>

            <div className="table-footer">
              <span>
                {filteredPatients.length} patient{filteredPatients.length > 1 ? 's' : ''}
                {hasFilters ? ` sur ${patients.length}` : ''}
              </span>
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          </>
        )}
      </section>

      {selectedPatientId !== null && (
        <PatientDetailModal
          key={selectedPatientId}
          patientId={selectedPatientId}
          onClose={closePatientDetail}
          onEdit={canManagePatients ? handleEditPatient : undefined}
          onDelete={canManagePatients ? handleDeletePatient : undefined}
          onCreateConsultation={handleOpenCreateConsultation}
          isStartingConsultation={isLoadingConsultationDoctors}
          isDeleting={deletingPatientId === selectedPatientId}
          actionError={deleteError}
        />
      )}

      {consultationPrefillPatient && (
        <ConsultationModal
          key={`consultation-${consultationPatientId}`}
          consultation={null}
          prefillAppointment={null}
          prefillPatient={consultationPrefillPatient}
          patients={consultationPatients}
          patientsError=""
          doctors={consultationDoctors}
          doctorsError=""
          doctorsLoading={isLoadingConsultationDoctors}
          onSave={handleSaveConsultation}
          onClose={() => setConsultationPatientId(null)}
        />
      )}

      {isFormOpen && (
        <PatientFormModal
          patient={patientBeingEdited}
          onSaved={handlePatientSaved}
          onClose={closePatientForm}
        />
      )}
    </>
  )
}

export default Patients

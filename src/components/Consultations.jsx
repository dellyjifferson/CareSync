import { useEffect, useMemo, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import {
  APPOINTMENT_STATUSES,
  buildDoctorsList,
  buildPatientsList,
  findAppointmentConflicts,
  formatDateTimeLabel,
  formatEndTime,
  generateAppointmentId,
  getInitials,
  getToneForId,
  loadAppointmentsState,
  matchesQueryFields,
  parseTimeToMinutes,
  saveAppointments,
} from '../data/consultationsData.js'
import { canManageRecords } from '../data/usersData.js'
import { getPatients } from '../api/patientApi.js'
import { getDoctors } from '../api/doctorApi.js'
import {
  createConsultation,
  deleteConsultation,
  getConsultations,
  mapConsultationRecord,
  toApiConsultationPayload,
  updateConsultation,
} from '../api/consultationApi.js'
import AppointmentDetailModal from './AppointmentDetailModal.jsx'
import AppointmentModal from './AppointmentModal.jsx'
import ConsultationDetailModal from './ConsultationDetailModal.jsx'
import ConsultationModal from './ConsultationModal.jsx'
import Icon from './Icon.jsx'
import Pagination from './Pagination.jsx'
import StatusBadge from './StatusBadge.jsx'

const PAGE_SIZE = 6

function Consultations({ currentUser, users, formattedDate }) {
  const { notify, confirm } = usePopup()
  const canManageConsultations = canManageRecords(currentUser)
  const [initialAppointments] = useState(() => loadAppointmentsState())
  const [consultations, setConsultations] = useState([])
  const [patients, setPatients] = useState([])
  const [patientsError, setPatientsError] = useState('')
  const [doctors, setDoctors] = useState([])
  const [doctorsError, setDoctorsError] = useState('')
  const [appointments, setAppointments] = useState(initialAppointments.appointments)
  const [loadError, setLoadError] = useState('')
  const [storageError, setStorageError] = useState(initialAppointments.error)
  const [isLoading, setIsLoading] = useState(true)
  const [reloadCount, setReloadCount] = useState(0)
  const [deletingConsultationId, setDeletingConsultationId] = useState(null)

  const [activeTab, setActiveTab] = useState('consultations')
  const [patientFilter, setPatientFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)

  const [isConsultationFormOpen, setIsConsultationFormOpen] = useState(false)
  const [editingConsultation, setEditingConsultation] = useState(null)
  const [prefillAppointment, setPrefillAppointment] = useState(null)
  const [viewingConsultation, setViewingConsultation] = useState(null)

  const [isAppointmentFormOpen, setIsAppointmentFormOpen] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState(null)
  const [viewingAppointment, setViewingAppointment] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    Promise.allSettled([
      getConsultations(controller.signal),
      getPatients('', controller.signal),
      getDoctors(controller.signal),
    ]).then(([consultationResult, patientResult, doctorResult]) => {
      if (controller.signal.aborted) return

      const errors = []
      if (consultationResult.status === 'fulfilled') {
        setConsultations(consultationResult.value.map((record) => mapConsultationRecord(record)))
      } else {
        setConsultations([])
        errors.push(`Consultations : ${consultationResult.reason.message}`)
      }

      if (patientResult.status === 'fulfilled') {
        setPatientsError('')
        setPatients(
          patientResult.value.map((patient) => {
            const name = [patient.Prenom, patient.Nom].filter(Boolean).join(' ')
            return {
              id: String(patient.Id_Patient),
              nom: name,
              initials: getInitials(name),
              tone: getToneForId(patient.Id_Patient),
              telephone: patient.Tel || '',
              dossier: 'Fiche patient',
            }
          }),
        )
      } else {
        setPatients([])
        setPatientsError(patientResult.reason.message)
        errors.push(`Patients : ${patientResult.reason.message}`)
      }

      if (doctorResult.status === 'fulfilled') {
        setDoctors(doctorResult.value)
        setDoctorsError('')
      } else {
        setDoctors([])
        setDoctorsError(doctorResult.reason.message)
        errors.push(`Médecins : ${doctorResult.reason.message}`)
      }

      setLoadError(errors.join(' · '))
      setIsLoading(false)
    })

    return () => controller.abort()
  }, [reloadCount])

  const persistAppointments = (nextList) => {
    setAppointments(nextList)
    const ok = saveAppointments(nextList)
    setStorageError(
      ok ? '' : 'Impossible de sauvegarder les rendez-vous dans le stockage local.',
    )
  }

  const handleReload = () => {
    setIsLoading(true)
    setLoadError('')
    setReloadCount((count) => count + 1)
    if (activeTab === 'appointments') {
      const reloaded = loadAppointmentsState()
      setAppointments(reloaded.appointments)
      setStorageError(reloaded.error)
      setIsLoading(false)
    }
  }

  const appointmentDoctors = useMemo(() => buildDoctorsList(users), [users])
  const appointmentPatients = useMemo(
    () => buildPatientsList([], appointments),
    [appointments],
  )

  const summary = useMemo(() => {
    const confirmedAppointments = appointments.filter(
      (item) => item.statut === 'Confirmé',
    ).length
    const pendingAppointments = appointments.filter(
      (item) => item.statut === 'En attente',
    ).length

    return {
      totalConsultations: consultations.length,
      confirmedAppointments,
      pendingAppointments,
    }
  }, [consultations, appointments])

  const handleSwitchTab = (nextTab) => {
    setActiveTab(nextTab)
    setStatusFilter('all')
    setCurrentPage(1)
  }

  const handleResetFilters = (showNotification = true) => {
    setPatientFilter('')
    setDateFilter('')
    setStatusFilter('all')
    setCurrentPage(1)
    if (showNotification) {
      notify({
        tone: 'info',
        icon: 'filtre',
        title: 'Filtres réinitialisés',
        message: 'Tous les éléments sont de nouveau affichés.',
        record: false,
      })
    }
  }

  const hasActiveFilters = Boolean(
    patientFilter.trim() || dateFilter || statusFilter !== 'all',
  )

  const filteredConsultations = useMemo(() => {
    return consultations
      .filter((item) => {
        if (
          patientFilter.trim() &&
          !matchesQueryFields([item.patientName], patientFilter)
        ) {
          return false
        }
        if (dateFilter && item.dateIso !== dateFilter) {
          return false
        }
        return true
      })
      .sort((a, b) => String(b.dateIso).localeCompare(String(a.dateIso)))
  }, [consultations, patientFilter, dateFilter])

  const filteredAppointments = useMemo(() => {
    return appointments
      .filter((item) => {
        if (
          patientFilter.trim() &&
          !matchesQueryFields([item.patientName], patientFilter)
        ) {
          return false
        }
        if (dateFilter && item.dateIso !== dateFilter) {
          return false
        }
        if (statusFilter !== 'all' && item.statut !== statusFilter) {
          return false
        }
        return true
      })
      .sort((a, b) => {
        const dateCmp = String(b.dateIso).localeCompare(String(a.dateIso))
        if (dateCmp !== 0) return dateCmp
        return (parseTimeToMinutes(a.heure) ?? 0) - (parseTimeToMinutes(b.heure) ?? 0)
      })
  }, [appointments, patientFilter, dateFilter, statusFilter])

  const activeItems =
    activeTab === 'consultations' ? filteredConsultations : filteredAppointments
  const totalPages = Math.max(1, Math.ceil(activeItems.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedConsultations = filteredConsultations.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )
  const paginatedAppointments = filteredAppointments.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const handleOpenCreateConsultation = (fromAppointment = null) => {
    setEditingConsultation(null)
    setPrefillAppointment(fromAppointment)
    setViewingAppointment(null)
    setIsConsultationFormOpen(true)
  }

  const handleOpenEditConsultation = (consultation) => {
    if (!canManageConsultations) return
    setViewingConsultation(null)
    setPrefillAppointment(null)
    setEditingConsultation(consultation)
    setIsConsultationFormOpen(true)
  }

  const handleSaveConsultation = async (payload) => {
    if (editingConsultation && !canManageConsultations) return
    const apiPayload = toApiConsultationPayload(payload)
    const patient = patients.find((item) => item.id === payload.patientId)
    const savedRecord = editingConsultation
      ? await updateConsultation(editingConsultation.id, apiPayload)
      : await createConsultation(apiPayload)
    const savedConsultation = mapConsultationRecord(savedRecord, patient)

    if (editingConsultation) {
      setConsultations((current) =>
        current.map((item) =>
          item.id === editingConsultation.id ? savedConsultation : item,
        ),
      )
      notify({
        tone: 'success',
        title: 'Consultation mise à jour',
        message: `La consultation #${editingConsultation.id} (${savedConsultation.patientName}) a été enregistrée.`,
      })
    } else {
      setConsultations((current) => [savedConsultation, ...current])
      if (prefillAppointment && canManageConsultations) {
        persistAppointments(
          appointments.map((appointment) =>
            appointment.id === prefillAppointment.id
              ? { ...appointment, statut: 'Terminé' }
              : appointment,
          ),
        )
      }

      notify({
        tone: 'success',
        title: 'Consultation enregistrée',
        message: `La consultation #${savedConsultation.id} pour ${savedConsultation.patientName} a été ajoutée.`,
      })
    }

    setIsConsultationFormOpen(false)
    setEditingConsultation(null)
    setPrefillAppointment(null)
    setActiveTab('consultations')
    setCurrentPage(1)
  }

  const handleRequestDeleteConsultation = async (consultation) => {
    if (!canManageConsultations) return
    const confirmed = await confirm({
      eyebrow: 'Confirmation de suppression',
      title: 'Supprimer cette consultation ?',
      message:
        'Cette action est irréversible. Une prescription liée peut empêcher la suppression; aucune prescription ne sera supprimée automatiquement.',
      details: `Consultation #${consultation.id} · ${consultation.patientName}`,
      confirmLabel: 'Supprimer définitivement',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'supprimer',
    })
    if (!confirmed) return

    setDeletingConsultationId(consultation.id)
    try {
      await deleteConsultation(consultation.id)
      setConsultations((current) =>
        current.filter((item) => item.id !== consultation.id),
      )
      if (viewingConsultation?.id === consultation.id) {
        setViewingConsultation(null)
      }
      notify({
        tone: 'success',
        icon: 'supprimer',
        title: 'Consultation supprimée',
        message: `La consultation #${consultation.id} (${consultation.patientName}) a été supprimée.`,
      })
    } catch (error) {
      setLoadError(error.message)
      notify({
        tone: 'error',
        title: 'Suppression impossible',
        message: error.status === 500
          ? 'Le serveur a refusé la suppression. Une prescription peut être liée à cette consultation.'
          : error.message,
      })
    } finally {
      setDeletingConsultationId(null)
    }
  }

  const handleOpenCreateAppointment = () => {
    setEditingAppointment(null)
    setIsAppointmentFormOpen(true)
  }

  const handleOpenEditAppointment = (appointment) => {
    if (!canManageConsultations) return
    setViewingAppointment(null)
    setEditingAppointment(appointment)
    setIsAppointmentFormOpen(true)
  }

  const handleSaveAppointment = (payload) => {
    if (editingAppointment && !canManageConsultations) return
    if (payload.statut !== 'Annulé') {
      const conflicts = findAppointmentConflicts(
        appointments,
        payload,
        editingAppointment?.id,
      )
      if (conflicts.doctorConflict || conflicts.patientConflict) {
        notify({
          tone: 'error',
          title: 'Conflit de réservation',
          message: 'Un autre rendez-vous actif occupe déjà ce créneau horaire.',
          record: false,
        })
        return
      }
    }

    const normalizedPayload = {
      ...payload,
      initials: payload.initials || getInitials(payload.patientName),
      tone: payload.tone || getToneForId(payload.patientId),
    }

    if (editingAppointment) {
      const next = appointments.map((item) =>
        item.id === editingAppointment.id ? { ...item, ...normalizedPayload } : item,
      )
      persistAppointments(next)
      notify({
        tone: 'success',
        title: 'Rendez-vous mis à jour',
        message: `Le rendez-vous ${editingAppointment.id} (${normalizedPayload.patientName}) a été modifié.`,
      })
    } else {
      const created = {
        id: generateAppointmentId(appointments),
        ...normalizedPayload,
      }
      persistAppointments([created, ...appointments])
      notify({
        tone: 'success',
        title: 'Rendez-vous planifié',
        message: `Le rendez-vous ${created.id} pour ${created.patientName} a été enregistré.`,
      })
    }

    setIsAppointmentFormOpen(false)
    setEditingAppointment(null)
    setActiveTab('appointments')
    setCurrentPage(1)
  }

  const handleConfirmAppointment = (appointment) => {
    if (!canManageConsultations) return
    const conflicts = findAppointmentConflicts(
      appointments,
      { ...appointment, statut: 'Confirmé' },
      appointment.id,
    )
    if (conflicts.doctorConflict || conflicts.patientConflict) {
      notify({
        tone: 'error',
        title: 'Impossible de confirmer',
        message: 'Un conflit horaire empêche la confirmation de ce rendez-vous.',
      })
      return
    }

    const updated = { ...appointment, statut: 'Confirmé' }
    persistAppointments(
      appointments.map((item) => (item.id === appointment.id ? updated : item)),
    )
    if (viewingAppointment?.id === appointment.id) {
      setViewingAppointment(updated)
    }
    notify({
      tone: 'success',
      title: 'Rendez-vous confirmé',
      message: `Le rendez-vous ${appointment.id} (${appointment.patientName}) est confirmé.`,
    })
  }

  const handleRequestCancelAppointment = async (appointment) => {
    if (!canManageConsultations) return
    const confirmed = await confirm({
      eyebrow: 'Annulation de rendez-vous',
      title: 'Annuler ce rendez-vous ?',
      message:
        'Le créneau sera libéré dans l’agenda du médecin et le statut passera à « Annulé ».',
      details: `${appointment.id} · ${appointment.patientName} · ${formatDateTimeLabel(
        appointment.dateIso,
        appointment.heure,
      )}`,
      confirmLabel: 'Confirmer l’annulation',
      cancelLabel: 'Conserver le RDV',
      tone: 'warning',
      icon: 'alerte',
    })
    if (!confirmed) return

    const updated = { ...appointment, statut: 'Annulé' }
    persistAppointments(
      appointments.map((item) => (item.id === appointment.id ? updated : item)),
    )
    if (viewingAppointment?.id === appointment.id) {
      setViewingAppointment(updated)
    }
    notify({
      tone: 'warning',
      icon: 'annuler',
      title: 'Rendez-vous annulé',
      message: `Le rendez-vous ${appointment.id} (${appointment.patientName}) a été annulé.`,
    })
  }

  const handleRequestDeleteAppointment = async (appointment) => {
    if (!canManageConsultations) return
    const confirmed = await confirm({
      eyebrow: 'Confirmation de suppression',
      title: 'Supprimer ce rendez-vous ?',
      message:
        'Cette action est irréversible. Le rendez-vous sera définitivement retiré de la liste.',
      details: `${appointment.id} · ${appointment.patientName} · ${appointment.motif}`,
      confirmLabel: 'Supprimer définitivement',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'supprimer',
    })
    if (!confirmed) return

    persistAppointments(appointments.filter((item) => item.id !== appointment.id))
    if (viewingAppointment?.id === appointment.id) {
      setViewingAppointment(null)
    }
    notify({
      tone: 'warning',
      icon: 'supprimer',
      title: 'Rendez-vous supprimé',
      message: `Le rendez-vous ${appointment.id} (${appointment.patientName}) a été supprimé.`,
    })
  }

  const activeCount = activeItems.length
  const totalCount =
    activeTab === 'consultations' ? consultations.length : appointments.length
  const activeError = activeTab === 'consultations' ? loadError : storageError

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="date-line">
            <span className="date-indicator" />
            {formattedDate}
          </div>
          <h1>Consultations & Rendez-vous</h1>
          <p className="page-subtitle">
            Consultations synchronisées avec la base et rendez-vous gérés localement.
          </p>
        </div>

        <div className="module-heading-actions">
          <button
            className={`btn ${activeTab === 'appointments' ? 'btn-primary' : 'btn-secondary'}`}
            type="button"
            onClick={handleOpenCreateAppointment}
          >
            <Icon name="plus" size={16} />
            Nouveau rendez-vous
          </button>
          <button
            className={`btn ${activeTab === 'consultations' ? 'btn-primary' : 'btn-secondary'}`}
            type="button"
            onClick={() => handleOpenCreateConsultation(null)}
            disabled={isLoading}
          >
            <Icon name="plus" size={16} />
            Nouvelle consultation
          </button>
        </div>
      </div>

      <div className="summary-bar" aria-label="Synthèse consultations et rendez-vous">
        <button
          type="button"
          className="summary-metric summary-metric-clickable"
          onClick={() => handleSwitchTab('consultations')}
        >
          <strong>{summary.totalConsultations}</strong>
          <span>consultations enregistrées</span>
        </button>
        <button
          type="button"
          className="summary-metric summary-metric-clickable"
          onClick={() => handleSwitchTab('appointments')}
        >
          <strong>{summary.confirmedAppointments}</strong>
          <span>RDV confirmés</span>
        </button>
        <div className="summary-metric">
          <strong>{summary.pendingAppointments}</strong>
          <span>RDV en attente</span>
        </div>
      </div>

      {activeError && (
        <div className="module-error-banner" role="alert">
          <div className="module-error-banner-text">
            <Icon name="alerte" size={16} />
            <span>{activeError}</span>
          </div>
          <button className="btn btn-secondary btn-sm" type="button" onClick={handleReload}>
            Réessayer
          </button>
        </div>
      )}

      <div>
        <div className="module-tabs" role="tablist" aria-label="Vues du module">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'consultations'}
            className={`module-tab${activeTab === 'consultations' ? ' is-active' : ''}`}
            onClick={() => handleSwitchTab('consultations')}
          >
            <Icon name="stethoscope" size={16} />
            <span>Consultations</span>
            <span className="module-tab-count">{consultations.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'appointments'}
            className={`module-tab${activeTab === 'appointments' ? ' is-active' : ''}`}
            onClick={() => handleSwitchTab('appointments')}
          >
            <Icon name="consultations" size={16} />
            <span>Rendez-vous</span>
            <span className="module-tab-count">{appointments.length}</span>
          </button>
        </div>
      </div>

      <section className="panel panel-flush" aria-labelledby="module-panel-title">
        <div className="panel-header">
          <div>
            <div className="eyebrow">
              {activeTab === 'consultations'
                ? 'Suivi des consultations'
                : 'Agenda des rendez-vous'}
            </div>
            <h2 id="module-panel-title">
              {activeTab === 'consultations'
                ? 'Liste des consultations'
                : 'Liste des rendez-vous'}
            </h2>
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
                placeholder="Nom ou prénom du patient..."
                aria-label="Rechercher par nom ou prénom du patient"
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

            <label className="filter-date-wrap">
              <Icon name="consultations" size={16} />
              <input
                type="date"
                aria-label="Filtrer par date"
                value={dateFilter}
                onChange={(event) => {
                  setDateFilter(event.target.value)
                  setCurrentPage(1)
                }}
              />
              {dateFilter && (
                <button
                  className="input-clear-btn"
                  type="button"
                  aria-label="Effacer le filtre date"
                  onClick={() => {
                    setDateFilter('')
                    setCurrentPage(1)
                  }}
                >
                  <Icon name="fermer" size={13} />
                </button>
              )}
            </label>

            {activeTab === 'appointments' && (
              <label className="filter-select-wrap">
                <Icon name="filtre" size={16} />
                <select
                  aria-label="Filtrer par statut"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value)
                    setCurrentPage(1)
                  }}
                >
                  <option value="all">Tous les statuts</option>
                  {APPOINTMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              className="text-button"
              type="button"
              disabled={!hasActiveFilters}
              onClick={() => handleResetFilters(true)}
            >
              Réinitialiser
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="module-loading-state" role="status" aria-live="polite">
            <div className="loading-row-skeleton" />
            <div className="loading-row-skeleton" />
            <div className="loading-row-skeleton" />
          </div>
        ) : activeTab === 'consultations' ? (
          <div className="table-scroll">
            <table className="sih-table">
              <thead>
                <tr>
                  <th scope="col">Patient</th>
                  <th scope="col">Médecin</th>
                  <th scope="col">Diagnostic</th>
                  <th scope="col">Date</th>
                  <th scope="col" className="actions-col">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedConsultations.map((consultation) => (
                    <tr key={consultation.id}>
                      <td>
                        <div className="patient-cell">
                          <span className="patient-avatar">
                            {consultation.initials || getInitials(consultation.patientName)}
                          </span>
                          <span className="patient-info">
                            <strong>{consultation.patientName}</strong>
                            <small>
                              Patient #{consultation.patientId} · Consultation #{consultation.id}
                            </small>
                          </span>
                        </div>
                      </td>
                      <td>{consultation.doctor}</td>
                      <td className="table-cell-wrap">
                        <span
                          className="cell-primary"
                          title={consultation.diagnostic}
                        >
                          {consultation.diagnostic || 'Non renseigné'}
                        </span>
                      </td>
                      <td className="appointment-date">
                        {formatDateTimeLabel(consultation.dateIso)}
                      </td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <button
                            className="row-action-btn"
                            type="button"
                            title="Consulter les détails"
                            aria-label={`Consulter ${consultation.id}`}
                            onClick={() => setViewingConsultation(consultation)}
                          >
                            <Icon name="oeil" size={16} />
                          </button>
                          {canManageConsultations && (
                            <>
                              <button
                                className="row-action-btn"
                                type="button"
                                title="Modifier la consultation"
                                aria-label={`Modifier ${consultation.id}`}
                                onClick={() => handleOpenEditConsultation(consultation)}
                              >
                                <Icon name="editer" size={16} />
                              </button>
                              <button
                                className="row-action-btn is-danger"
                                type="button"
                                title="Supprimer la consultation"
                                aria-label={`Supprimer la consultation ${consultation.id}`}
                                disabled={deletingConsultationId === consultation.id}
                                onClick={() => handleRequestDeleteConsultation(consultation)}
                              >
                                <Icon name="supprimer" size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>

            {filteredConsultations.length === 0 && (
              <div className="empty-state-box">
                <p>
                  {hasActiveFilters
                    ? 'Aucune consultation ne correspond aux filtres sélectionnés.'
                    : 'Aucune consultation enregistrée pour le moment.'}
                </p>
                {hasActiveFilters ? (
                  <button
                    className="btn btn-secondary btn-sm"
                    type="button"
                    onClick={() => handleResetFilters(false)}
                  >
                    Réinitialiser les filtres
                  </button>
                ) : (
                  <button
                    className="btn btn-primary btn-sm"
                    type="button"
                    onClick={() => handleOpenCreateConsultation(null)}
                  >
                    <Icon name="plus" size={15} />
                    Nouvelle consultation
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="sih-table">
              <thead>
                <tr>
                  <th scope="col">Patient</th>
                  <th scope="col">Médecin</th>
                  <th scope="col">Motif & durée</th>
                  <th scope="col">Date & créneau</th>
                  <th scope="col">Statut</th>
                  <th scope="col" className="actions-col">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedAppointments.map((appointment) => {
                  const canConfirm = appointment.statut === 'En attente'
                  const canCancel =
                    appointment.statut !== 'Annulé' && appointment.statut !== 'Terminé'
                  const canCreateConsultation =
                    appointment.statut !== 'Annulé' && appointment.statut !== 'Terminé'
                  return (
                    <tr key={appointment.id}>
                      <td>
                        <div className="patient-cell">
                          <span className="patient-avatar">
                            {appointment.initials || getInitials(appointment.patientName)}
                          </span>
                          <span className="patient-info">
                            <strong>{appointment.patientName}</strong>
                            <small>
                              {appointment.patientId} · {appointment.id}
                            </small>
                          </span>
                        </div>
                      </td>
                      <td>{appointment.doctor}</td>
                      <td className="table-cell-wrap">
                        <div className="cell-primary">{appointment.motif}</div>
                        <span className="cell-secondary">
                          Durée : {appointment.duree || 30} min
                          {appointment.notes ? ` · ${appointment.notes}` : ''}
                        </span>
                      </td>
                      <td className="appointment-date">
                        {formatDateTimeLabel(appointment.dateIso, appointment.heure)} –{' '}
                        {formatEndTime(appointment.heure, appointment.duree)}
                      </td>
                      <td>
                        <StatusBadge label={appointment.statut} />
                      </td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <button
                            className="row-action-btn"
                            type="button"
                            title="Consulter les détails"
                            aria-label={`Consulter ${appointment.id}`}
                            onClick={() => setViewingAppointment(appointment)}
                          >
                            <Icon name="oeil" size={16} />
                          </button>
                          {canManageConsultations && canConfirm && (
                            <button
                              className="row-action-btn"
                              type="button"
                              title="Confirmer le rendez-vous"
                              aria-label={`Confirmer ${appointment.id}`}
                              onClick={() => handleConfirmAppointment(appointment)}
                            >
                              <Icon name="valider" size={16} />
                            </button>
                          )}
                          {canCreateConsultation && (
                            <button
                              className="row-action-btn"
                              type="button"
                              title="Préremplir une nouvelle consultation"
                              aria-label={`Créer une consultation depuis ${appointment.id}`}
                              onClick={() => handleOpenCreateConsultation(appointment)}
                            >
                              <Icon name="plus" size={16} />
                            </button>
                          )}
                          {canManageConsultations && (
                            <button
                              className="row-action-btn"
                              type="button"
                              title="Modifier le rendez-vous"
                              aria-label={`Modifier ${appointment.id}`}
                              onClick={() => handleOpenEditAppointment(appointment)}
                            >
                              <Icon name="editer" size={16} />
                            </button>
                          )}
                          {canManageConsultations && canCancel && (
                            <button
                              className="row-action-btn is-danger"
                              type="button"
                              title="Annuler le rendez-vous"
                              aria-label={`Annuler ${appointment.id}`}
                              onClick={() => handleRequestCancelAppointment(appointment)}
                            >
                              <Icon name="annuler" size={16} />
                            </button>
                          )}
                          {canManageConsultations && (
                            <button
                              className="row-action-btn is-danger"
                              type="button"
                              title="Supprimer le rendez-vous"
                              aria-label={`Supprimer ${appointment.id}`}
                              onClick={() => handleRequestDeleteAppointment(appointment)}
                            >
                              <Icon name="supprimer" size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {filteredAppointments.length === 0 && (
              <div className="empty-state-box">
                <p>
                  {hasActiveFilters
                    ? 'Aucun rendez-vous ne correspond aux filtres sélectionnés.'
                    : 'Aucun rendez-vous enregistré pour le moment.'}
                </p>
                {hasActiveFilters ? (
                  <button
                    className="btn btn-secondary btn-sm"
                    type="button"
                    onClick={() => handleResetFilters(false)}
                  >
                    Réinitialiser les filtres
                  </button>
                ) : (
                  <button
                    className="btn btn-primary btn-sm"
                    type="button"
                    onClick={handleOpenCreateAppointment}
                  >
                    <Icon name="plus" size={15} />
                    Nouveau rendez-vous
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="table-footer">
          <span>
            {activeCount}{' '}
            {activeTab === 'consultations'
              ? `consultation${activeCount > 1 ? 's' : ''}`
              : 'rendez-vous'}
            {hasActiveFilters ? ` sur ${totalCount}` : ''}
            {activeTab === 'appointments' ? ' · Prévention des conflits active' : ' · Données de la base'}
          </span>
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      </section>

      {isConsultationFormOpen && (
        <ConsultationModal
          consultation={editingConsultation}
          prefillAppointment={prefillAppointment}
          patients={patients}
          patientsError={patientsError}
          doctors={doctors}
          doctorsError={doctorsError}
          doctorsLoading={isLoading}
          onSave={handleSaveConsultation}
          onClose={() => {
            setIsConsultationFormOpen(false)
            setEditingConsultation(null)
            setPrefillAppointment(null)
          }}
        />
      )}

      {viewingConsultation && (
        <ConsultationDetailModal
          consultation={viewingConsultation}
          onEdit={canManageConsultations ? handleOpenEditConsultation : undefined}
          onDelete={canManageConsultations ? handleRequestDeleteConsultation : undefined}
          isDeleting={deletingConsultationId === viewingConsultation.id}
          onClose={() => setViewingConsultation(null)}
        />
      )}

      {isAppointmentFormOpen && (
        <AppointmentModal
          appointment={editingAppointment}
          appointments={appointments}
          patients={appointmentPatients}
          doctors={appointmentDoctors}
          canManageAppointment={canManageConsultations}
          onSave={handleSaveAppointment}
          onClose={() => {
            setIsAppointmentFormOpen(false)
            setEditingAppointment(null)
          }}
        />
      )}

      {viewingAppointment && (
        <AppointmentDetailModal
          appointment={viewingAppointment}
          onCreateConsultation={handleOpenCreateConsultation}
          onConfirmAppointment={
            canManageConsultations ? handleConfirmAppointment : undefined
          }
          onCancelAppointment={
            canManageConsultations ? handleRequestCancelAppointment : undefined
          }
          onEdit={canManageConsultations ? handleOpenEditAppointment : undefined}
          onDelete={canManageConsultations ? handleRequestDeleteAppointment : undefined}
          onClose={() => setViewingAppointment(null)}
        />
      )}
    </>
  )
}

export default Consultations

import { useEffect, useMemo, useRef, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import {
  APPOINTMENT_STATUSES,
  CONSULTATION_STATUSES,
  buildDoctorsList,
  buildPatientsList,
  findAppointmentConflicts,
  formatDateTimeLabel,
  formatEndTime,
  generateAppointmentId,
  generateConsultationId,
  getInitials,
  getToneForId,
  loadConsultationsState,
  matchesQueryFields,
  parseTimeToMinutes,
  saveAppointments,
  saveConsultations,
} from '../data/consultationsData.js'
import AppointmentDetailModal from './AppointmentDetailModal.jsx'
import AppointmentModal from './AppointmentModal.jsx'
import ConsultationDetailModal from './ConsultationDetailModal.jsx'
import ConsultationModal from './ConsultationModal.jsx'
import Icon from './Icon.jsx'
import Pagination from './Pagination.jsx'
import StatusBadge from './StatusBadge.jsx'

const PAGE_SIZE = 6

function Consultations({ users, formattedDate }) {
  const { notify, confirm } = usePopup()
  const [initialData] = useState(() => loadConsultationsState())
  const [consultations, setConsultations] = useState(initialData.consultations)
  const [appointments, setAppointments] = useState(initialData.appointments)
  const [loadError, setLoadError] = useState(initialData.error)
  const [storageError, setStorageError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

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

  const refreshTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current)
      }
    }
  }, [])

  const persistConsultations = (nextList) => {
    setConsultations(nextList)
    const ok = saveConsultations(nextList)
    setStorageError(
      ok ? '' : 'Impossible de sauvegarder les consultations dans le stockage local.',
    )
  }

  const persistAppointments = (nextList) => {
    setAppointments(nextList)
    const ok = saveAppointments(nextList)
    setStorageError(
      ok ? '' : 'Impossible de sauvegarder les rendez-vous dans le stockage local.',
    )
  }

  const handleReload = () => {
    if (refreshTimerRef.current) {
      window.clearTimeout(refreshTimerRef.current)
    }
    setIsLoading(true)
    setLoadError('')
    refreshTimerRef.current = window.setTimeout(() => {
      const reloaded = loadConsultationsState()
      setConsultations(reloaded.consultations)
      setAppointments(reloaded.appointments)
      setLoadError(reloaded.error)
      setStorageError('')
      setIsLoading(false)
      refreshTimerRef.current = null
    }, 200)
  }

  const doctors = useMemo(() => buildDoctorsList(users), [users])
  const patients = useMemo(
    () => buildPatientsList(consultations, appointments),
    [consultations, appointments],
  )

  const appointmentsById = useMemo(
    () => new Map(appointments.map((item) => [item.id, item])),
    [appointments],
  )

  const consultationByAppointmentId = useMemo(() => {
    const map = new Map()
    consultations.forEach((item) => {
      if (item.rendezVousId && !map.has(item.rendezVousId)) {
        map.set(item.rendezVousId, item)
      }
    })
    return map
  }, [consultations])

  const summary = useMemo(() => {
    const activeConsultations = consultations.filter(
      (item) => item.status === 'En cours' || item.status === 'À venir',
    ).length
    const completedConsultations = consultations.filter(
      (item) => item.status === 'Terminée',
    ).length
    const confirmedAppointments = appointments.filter(
      (item) => item.statut === 'Confirmé',
    ).length
    const pendingAppointments = appointments.filter(
      (item) => item.statut === 'En attente',
    ).length

    return {
      totalConsultations: consultations.length,
      activeConsultations,
      completedConsultations,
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
        if (statusFilter !== 'all' && item.status !== statusFilter) {
          return false
        }
        return true
      })
      .sort((a, b) => {
        const dateCmp = String(b.dateIso).localeCompare(String(a.dateIso))
        if (dateCmp !== 0) return dateCmp
        return (parseTimeToMinutes(b.heure) ?? 0) - (parseTimeToMinutes(a.heure) ?? 0)
      })
  }, [consultations, patientFilter, dateFilter, statusFilter])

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
    setViewingConsultation(null)
    setPrefillAppointment(null)
    setEditingConsultation(consultation)
    setIsConsultationFormOpen(true)
  }

  const handleSaveConsultation = (payload) => {
    const normalizedPayload = {
      ...payload,
      initials: payload.initials || getInitials(payload.patientName),
      tone: payload.tone || getToneForId(payload.patientId),
    }

    if (editingConsultation) {
      const next = consultations.map((item) =>
        item.id === editingConsultation.id ? { ...item, ...normalizedPayload } : item,
      )
      persistConsultations(next)
      notify({
        tone: 'success',
        title: 'Consultation mise à jour',
        message: `La consultation ${editingConsultation.id} (${normalizedPayload.patientName}) a été enregistrée.`,
      })
    } else {
      const created = {
        id: generateConsultationId(consultations),
        ...normalizedPayload,
      }
      persistConsultations([created, ...consultations])

      if (created.rendezVousId) {
        const targetAppointment = appointmentsById.get(created.rendezVousId)
        if (targetAppointment && targetAppointment.statut !== 'Terminé') {
          const nextStatus = created.status === 'Terminée' ? 'Terminé' : 'Confirmé'
          persistAppointments(
            appointments.map((rdv) =>
              rdv.id === created.rendezVousId ? { ...rdv, statut: nextStatus } : rdv,
            ),
          )
        }
      }

      notify({
        tone: 'success',
        title: 'Consultation enregistrée',
        message: `La consultation ${created.id} pour ${created.patientName} a été ajoutée.`,
      })
    }

    setIsConsultationFormOpen(false)
    setEditingConsultation(null)
    setPrefillAppointment(null)
    setActiveTab('consultations')
    setCurrentPage(1)
  }

  const handleRequestDeleteConsultation = async (consultation) => {
    const confirmed = await confirm({
      eyebrow: 'Confirmation de suppression',
      title: 'Supprimer cette consultation ?',
      message:
        'Cette action est irréversible. Le dossier de cette consultation sera définitivement supprimé.',
      details: `${consultation.id} · ${consultation.patientName} · ${consultation.reason}`,
      confirmLabel: 'Supprimer définitivement',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'supprimer',
    })
    if (!confirmed) return

    persistConsultations(consultations.filter((item) => item.id !== consultation.id))
    if (viewingConsultation?.id === consultation.id) {
      setViewingConsultation(null)
    }
    notify({
      tone: 'warning',
      icon: 'supprimer',
      title: 'Consultation supprimée',
      message: `La consultation ${consultation.id} (${consultation.patientName}) a été supprimée.`,
    })
  }

  const handleOpenCreateAppointment = () => {
    setEditingAppointment(null)
    setIsAppointmentFormOpen(true)
  }

  const handleOpenEditAppointment = (appointment) => {
    setViewingAppointment(null)
    setEditingAppointment(appointment)
    setIsAppointmentFormOpen(true)
  }

  const handleSaveAppointment = (payload) => {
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

  const statusOptions =
    activeTab === 'consultations' ? CONSULTATION_STATUSES : APPOINTMENT_STATUSES
  const activeCount = activeItems.length
  const totalCount =
    activeTab === 'consultations' ? consultations.length : appointments.length
  const activeError = loadError || storageError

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
            Gestion clinique des consultations et planification des rendez-vous sans conflit.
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
        <div className="summary-metric">
          <strong>{summary.activeConsultations}</strong>
          <span>en cours ou à venir</span>
        </div>
        <div className="summary-metric">
          <strong>{summary.completedConsultations}</strong>
          <span>terminées</span>
        </div>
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
                {statusOptions.map((status) => (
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
                  <th scope="col">Motif & diagnostic</th>
                  <th scope="col">Date & heure</th>
                  <th scope="col">Statut</th>
                  <th scope="col" className="actions-col">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedConsultations.map((consultation) => {
                  const linkedAppointment = consultation.rendezVousId
                    ? appointmentsById.get(consultation.rendezVousId)
                    : null
                  return (
                    <tr key={consultation.id}>
                      <td>
                        <div className="patient-cell">
                          <span className="patient-avatar">
                            {consultation.initials || getInitials(consultation.patientName)}
                          </span>
                          <span className="patient-info">
                            <strong>{consultation.patientName}</strong>
                            <small>
                              {consultation.patientId} · {consultation.id}
                            </small>
                          </span>
                        </div>
                      </td>
                      <td>{consultation.doctor}</td>
                      <td className="table-cell-wrap">
                        <div className="cell-primary">{consultation.reason}</div>
                        <span
                          className="cell-secondary"
                          title={consultation.diagnostic || consultation.observations || ''}
                        >
                          {consultation.diagnostic ||
                            consultation.observations ||
                            'Diagnostic en attente'}
                        </span>
                        {linkedAppointment && (
                          <button
                            type="button"
                            className="relation-pill"
                            onClick={() => setViewingAppointment(linkedAppointment)}
                          >
                            RDV · {linkedAppointment.id}
                          </button>
                        )}
                      </td>
                      <td className="appointment-date">
                        {formatDateTimeLabel(consultation.dateIso, consultation.heure)}
                      </td>
                      <td>
                        <StatusBadge label={consultation.status} />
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
                            aria-label={`Supprimer ${consultation.id}`}
                            onClick={() => handleRequestDeleteConsultation(consultation)}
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
                  const linkedConsultation = consultationByAppointmentId.get(appointment.id)
                  const canConfirm = appointment.statut === 'En attente'
                  const canCancel =
                    appointment.statut !== 'Annulé' && appointment.statut !== 'Terminé'
                  const canCreateConsultation =
                    appointment.statut !== 'Annulé' && !linkedConsultation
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
                        {linkedConsultation && (
                          <button
                            type="button"
                            className="relation-pill"
                            onClick={() => setViewingConsultation(linkedConsultation)}
                          >
                            Consultation · {linkedConsultation.id}
                          </button>
                        )}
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
                          {canConfirm && (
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
                              title="Créer une consultation liée"
                              aria-label={`Créer une consultation depuis ${appointment.id}`}
                              onClick={() => handleOpenCreateConsultation(appointment)}
                            >
                              <Icon name="plus" size={16} />
                            </button>
                          )}
                          <button
                            className="row-action-btn"
                            type="button"
                            title="Modifier le rendez-vous"
                            aria-label={`Modifier ${appointment.id}`}
                            onClick={() => handleOpenEditAppointment(appointment)}
                          >
                            <Icon name="editer" size={16} />
                          </button>
                          {canCancel && (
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
                          <button
                            className="row-action-btn is-danger"
                            type="button"
                            title="Supprimer le rendez-vous"
                            aria-label={`Supprimer ${appointment.id}`}
                            onClick={() => handleRequestDeleteAppointment(appointment)}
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
            {hasActiveFilters ? ` sur ${totalCount}` : ''} · Prévention des conflits active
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
          doctors={doctors}
          appointments={appointments}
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
          linkedAppointment={
            viewingConsultation.rendezVousId
              ? appointmentsById.get(viewingConsultation.rendezVousId)
              : null
          }
          onOpenAppointment={(rdv) => {
            setViewingConsultation(null)
            setViewingAppointment(rdv)
          }}
          onEdit={handleOpenEditConsultation}
          onDelete={handleRequestDeleteConsultation}
          onClose={() => setViewingConsultation(null)}
        />
      )}

      {isAppointmentFormOpen && (
        <AppointmentModal
          appointment={editingAppointment}
          appointments={appointments}
          patients={patients}
          doctors={doctors}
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
          linkedConsultation={consultationByAppointmentId.get(viewingAppointment.id) || null}
          onOpenConsultation={(consultation) => {
            setViewingAppointment(null)
            setViewingConsultation(consultation)
          }}
          onCreateConsultation={handleOpenCreateConsultation}
          onConfirmAppointment={handleConfirmAppointment}
          onCancelAppointment={handleRequestCancelAppointment}
          onEdit={handleOpenEditAppointment}
          onDelete={handleRequestDeleteAppointment}
          onClose={() => setViewingAppointment(null)}
        />
      )}
    </>
  )
}

export default Consultations

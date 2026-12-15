import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_STATUSES,
  findAppointmentConflicts,
  formatDisplayDate,
  formatEndTime,
  getTodayIsoDate,
  matchesQueryFields,
  normalizeText,
  parseTimeToMinutes,
} from '../data/consultationsData.js'
import Icon from './Icon.jsx'

function createInitialForm(appointment, patients, doctors) {
  if (appointment) {
    return {
      patientId: appointment.patientId,
      patientName: appointment.patientName,
      doctor: appointment.doctor,
      dateIso: appointment.dateIso,
      heure: appointment.heure,
      duree: Number(appointment.duree) || 30,
      motif: appointment.motif,
      statut: appointment.statut || 'En attente',
      notes: appointment.notes ?? '',
    }
  }

  return {
    patientId: patients[0]?.id || '',
    patientName: patients[0]?.nom || '',
    doctor: doctors[0]?.nom || '',
    dateIso: getTodayIsoDate(),
    heure: '10:00',
    duree: 30,
    motif: '',
    statut: 'En attente',
    notes: '',
  }
}

function AppointmentModal({
  appointment,
  appointments,
  patients,
  doctors,
  canManageAppointment = true,
  onSave,
  onClose,
}) {
  const { notify, confirm, isConfirmOpen } = usePopup()
  const isEditing = Boolean(appointment)
  const [initialForm] = useState(() => createInitialForm(appointment, patients, doctors))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})

  const initialPatient = patients.find((item) => item.id === initialForm.patientId)
  const [patientQuery, setPatientQuery] = useState(
    initialPatient
      ? `${initialPatient.nom} (${initialPatient.id})`
      : initialForm.patientName
        ? `${initialForm.patientName} (${initialForm.patientId})`
        : '',
  )
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const blurTimeoutRef = useRef(null)

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        window.clearTimeout(blurTimeoutRef.current)
      }
    }
  }, [])

  const isDirty = Object.keys(initialForm).some(
    (key) => String(form[key] ?? '') !== String(initialForm[key] ?? ''),
  )

  const handleRequestClose = useCallback(async () => {
    if (isConfirmOpen) return
    if (!isDirty) {
      onClose()
      return
    }
    const confirmed = await confirm({
      eyebrow: 'Modifications non enregistrées',
      title: 'Quitter sans enregistrer ?',
      message:
        'Les informations saisies pour ce rendez-vous ne seront pas conservées si vous fermez cette fenêtre.',
      confirmLabel: 'Quitter sans enregistrer',
      cancelLabel: 'Continuer la saisie',
      tone: 'warning',
      icon: 'alerte',
    })
    if (confirmed) {
      onClose()
    }
  }, [isConfirmOpen, isDirty, confirm, onClose])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isConfirmOpen) {
        if (isSuggestionsOpen) {
          setIsSuggestionsOpen(false)
          return
        }
        handleRequestClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleRequestClose, isConfirmOpen, isSuggestionsOpen])

  const selectedPatient = patients.find((item) => item.id === form.patientId)

  const matchingPatients = useMemo(() => {
    const selectedLabel = selectedPatient
      ? `${selectedPatient.nom} (${selectedPatient.id})`
      : ''
    if (selectedPatient && patientQuery === selectedLabel) {
      return patients.slice(0, 8)
    }
    return patients
      .filter((patient) => matchesQueryFields([patient.nom, patient.id], patientQuery))
      .slice(0, 8)
  }, [patients, patientQuery, selectedPatient])

  const doctorDaySlots = useMemo(() => {
    if (!form.doctor || !form.dateIso) return []
    return appointments
      .filter(
        (item) =>
          item.id !== appointment?.id &&
          item.statut !== 'Annulé' &&
          item.dateIso === form.dateIso &&
          normalizeText(item.doctor) === normalizeText(form.doctor),
      )
      .sort((a, b) => (parseTimeToMinutes(a.heure) ?? 0) - (parseTimeToMinutes(b.heure) ?? 0))
  }, [appointments, appointment?.id, form.doctor, form.dateIso])

  const conflicts = useMemo(() => {
    if (form.statut === 'Annulé') {
      return { doctorConflict: null, patientConflict: null }
    }
    return findAppointmentConflicts(appointments, form, appointment?.id)
  }, [appointments, form, appointment?.id])

  const hasConflict = Boolean(conflicts.doctorConflict || conflicts.patientConflict)

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field] || errors.conflict) {
      setErrors((prev) => ({ ...prev, [field]: '', conflict: '' }))
    }
  }

  const handlePatientQueryChange = (value) => {
    setPatientQuery(value)
    setIsSuggestionsOpen(true)
    if (form.patientId) {
      setForm((prev) => ({ ...prev, patientId: '', patientName: '' }))
    }
  }

  const handleSelectPatient = (patient) => {
    setForm((prev) => ({
      ...prev,
      patientId: patient.id,
      patientName: patient.nom,
    }))
    setErrors((prev) => ({ ...prev, patientId: '', conflict: '' }))
    setPatientQuery(`${patient.nom} (${patient.id})`)
    setIsSuggestionsOpen(false)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.patientId) {
      nextErrors.patientId = 'Veuillez sélectionner un patient dans la liste.'
    }
    if (!form.doctor.trim()) {
      nextErrors.doctor = 'Le médecin est requis.'
    }
    if (!form.dateIso) {
      nextErrors.dateIso = 'La date du rendez-vous est requise.'
    }
    if (!form.heure) {
      nextErrors.heure = 'L’heure du rendez-vous est requise.'
    }
    if (!form.motif.trim()) {
      nextErrors.motif = 'Le motif du rendez-vous est requis.'
    }
    if (hasConflict) {
      nextErrors.conflict =
        'Ce créneau présente un conflit de réservation. Choisissez un autre horaire.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      notify({
        tone: 'error',
        title: hasConflict ? 'Conflit d’horaire détecté' : 'Formulaire incomplet',
        message:
          nextErrors.conflict ||
          'Veuillez corriger les champs signalés avant d’enregistrer.',
        record: false,
      })
      return
    }

    onSave({
      patientId: form.patientId,
      patientName: selectedPatient?.nom || form.patientName,
      initials: selectedPatient?.initials,
      tone: selectedPatient?.tone,
      doctor: form.doctor.trim(),
      dateIso: form.dateIso,
      heure: form.heure,
      duree: Number(form.duree) || 30,
      motif: form.motif.trim(),
      statut: canManageAppointment ? form.statut : 'En attente',
      notes: form.notes.trim(),
    })
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appointment-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleRequestClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="eyebrow">
              {isEditing ? `Modification · ${appointment.id}` : 'Nouveau rendez-vous'}
            </div>
            <h2 id="appointment-modal-title">
              {isEditing ? 'Modifier le rendez-vous' : 'Planifier un rendez-vous'}
            </h2>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Fermer la fenêtre"
            onClick={handleRequestClose}
          >
            <Icon name="fermer" size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">1. Patient & praticien</h3>
              <p className="form-section-desc">
                Sélectionnez le patient, le médecin et le statut du rendez-vous.
              </p>
            </div>

            <div className="form-field autocomplete-field">
              <label htmlFor="rdv-patient-search">
                Patient associé <span className="required-mark">*</span>
              </label>
              <div className="autocomplete-input-wrap">
                <Icon name="recherche" size={16} />
                <input
                  id="rdv-patient-search"
                  type="text"
                  autoComplete="off"
                  placeholder="Rechercher par nom, prénom ou identifiant..."
                  value={patientQuery}
                  onFocus={() => {
                    if (blurTimeoutRef.current) {
                      window.clearTimeout(blurTimeoutRef.current)
                      blurTimeoutRef.current = null
                    }
                    setIsSuggestionsOpen(true)
                  }}
                  onBlur={() => {
                    blurTimeoutRef.current = window.setTimeout(() => {
                      blurTimeoutRef.current = null
                      setIsSuggestionsOpen(false)
                    }, 150)
                  }}
                  onChange={(event) => handlePatientQueryChange(event.target.value)}
                  aria-invalid={Boolean(errors.patientId)}
                  aria-expanded={isSuggestionsOpen}
                  aria-autocomplete="list"
                />
                {patientQuery && (
                  <button
                    className="input-clear-btn"
                    type="button"
                    aria-label="Effacer le patient"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setPatientQuery('')
                      setForm((prev) => ({ ...prev, patientId: '', patientName: '' }))
                      setIsSuggestionsOpen(true)
                    }}
                  >
                    <Icon name="fermer" size={13} />
                  </button>
                )}
              </div>

              {isSuggestionsOpen && (
                <div className="autocomplete-dropdown" role="listbox">
                  {matchingPatients.length > 0 ? (
                    matchingPatients.map((patient) => (
                      <button
                        key={patient.id}
                        type="button"
                        role="option"
                        aria-selected={patient.id === form.patientId}
                        className={`autocomplete-option${
                          patient.id === form.patientId ? ' is-selected' : ''
                        }`}
                        onMouseDown={(event) => {
                          event.preventDefault()
                          handleSelectPatient(patient)
                        }}
                      >
                        <span className="patient-avatar">{patient.initials}</span>
                        <span className="autocomplete-option-text">
                          <strong>
                            {patient.nom} <small>({patient.id})</small>
                          </strong>
                          <span>
                            {patient.dossier || 'Dossier patient'}
                            {patient.telephone ? ` · ${patient.telephone}` : ''}
                          </span>
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="autocomplete-empty">
                      Aucun patient trouvé pour « {patientQuery} ».
                    </div>
                  )}
                </div>
              )}

              {errors.patientId && <span className="form-error">{errors.patientId}</span>}
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="rdv-doctor">
                  Médecin <span className="required-mark">*</span>
                </label>
                <select
                  id="rdv-doctor"
                  value={form.doctor}
                  onChange={(event) => handleChange('doctor', event.target.value)}
                  aria-invalid={Boolean(errors.doctor || conflicts.doctorConflict)}
                >
                  <option value="">Sélectionner un médecin</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.nom}>
                      {doctor.nom}
                    </option>
                  ))}
                </select>
                {errors.doctor && <span className="form-error">{errors.doctor}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="rdv-statut">Statut</label>
                <select
                  id="rdv-statut"
                  value={form.statut}
                  onChange={(event) => handleChange('statut', event.target.value)}
                  disabled={!canManageAppointment}
                >
                  {(canManageAppointment ? APPOINTMENT_STATUSES : ['En attente']).map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">2. Créneau horaire & disponibilités</h3>
              <p className="form-section-desc">
                Vérification automatique des chevauchements d’agenda.
              </p>
            </div>

            <div className="form-grid-3">
              <div className="form-field">
                <label htmlFor="rdv-date">
                  Date <span className="required-mark">*</span>
                </label>
                <input
                  id="rdv-date"
                  type="date"
                  value={form.dateIso}
                  onChange={(event) => handleChange('dateIso', event.target.value)}
                  aria-invalid={Boolean(errors.dateIso || hasConflict)}
                />
                {errors.dateIso && <span className="form-error">{errors.dateIso}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="rdv-heure">
                  Heure <span className="required-mark">*</span>
                </label>
                <input
                  id="rdv-heure"
                  type="time"
                  value={form.heure}
                  onChange={(event) => handleChange('heure', event.target.value)}
                  aria-invalid={Boolean(errors.heure || hasConflict)}
                />
                {errors.heure && <span className="form-error">{errors.heure}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="rdv-duree">Durée</label>
                <select
                  id="rdv-duree"
                  value={form.duree}
                  onChange={(event) => handleChange('duree', Number(event.target.value))}
                >
                  {APPOINTMENT_DURATIONS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} min
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {hasConflict && (
              <div className="conflict-alert" role="alert">
                <Icon name="alerte" size={17} />
                <div>
                  <strong>Conflit de réservation détecté</strong>
                  {conflicts.doctorConflict && (
                    <div>
                      {form.doctor} a déjà le rendez-vous {conflicts.doctorConflict.id} (
                      {conflicts.doctorConflict.patientName}) de {conflicts.doctorConflict.heure} à{' '}
                      {formatEndTime(conflicts.doctorConflict.heure, conflicts.doctorConflict.duree)}.
                    </div>
                  )}
                  {conflicts.patientConflict && (
                    <div>
                      {conflicts.patientConflict.patientName} a déjà le rendez-vous{' '}
                      {conflicts.patientConflict.id} avec {conflicts.patientConflict.doctor} de{' '}
                      {conflicts.patientConflict.heure} à{' '}
                      {formatEndTime(
                        conflicts.patientConflict.heure,
                        conflicts.patientConflict.duree,
                      )}
                      .
                    </div>
                  )}
                </div>
              </div>
            )}

            {doctorDaySlots.length > 0 && (
              <div className="busy-slots-box">
                <span className="busy-slots-label">
                  Créneaux déjà réservés pour {form.doctor} le {formatDisplayDate(form.dateIso)} :
                </span>
                <div className="busy-slots-list">
                  {doctorDaySlots.map((slot) => (
                    <span key={slot.id} className="busy-slot-pill">
                      <strong>
                        {slot.heure}–{formatEndTime(slot.heure, slot.duree)}
                      </strong>
                      <span>
                        {slot.patientName} ({slot.statut})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">3. Objet du rendez-vous</h3>
              <p className="form-section-desc">
                Précisez le motif principal et les consignes d’accueil.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="rdv-motif">
                Motif du rendez-vous <span className="required-mark">*</span>
              </label>
              <input
                id="rdv-motif"
                type="text"
                placeholder="Ex. Contrôle de routine, bilan cardiaque..."
                value={form.motif}
                onChange={(event) => handleChange('motif', event.target.value)}
                aria-invalid={Boolean(errors.motif)}
              />
              {errors.motif && <span className="form-error">{errors.motif}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="rdv-notes">Notes complémentaires</label>
              <textarea
                id="rdv-notes"
                rows={2}
                placeholder="Préparation demandée, documents à apporter, consignes d’accueil..."
                value={form.notes}
                onChange={(event) => handleChange('notes', event.target.value)}
              />
            </div>
          </section>

          <div className="modal-actions">
            <button className="btn btn-secondary" type="button" onClick={handleRequestClose}>
              Annuler
            </button>
            <button className="btn btn-primary" type="submit" disabled={hasConflict}>
              <Icon name="valider" size={16} />
              {isEditing ? 'Enregistrer les modifications' : 'Confirmer la réservation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AppointmentModal

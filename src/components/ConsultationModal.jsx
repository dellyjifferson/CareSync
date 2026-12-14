import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import {
  CONSULTATION_STATUSES,
  formatDisplayDate,
  getTodayIsoDate,
  matchesQueryFields,
} from '../data/consultationsData.js'
import Icon from './Icon.jsx'

function createInitialForm(consultation, prefillAppointment, patients, doctors) {
  if (consultation) {
    return {
      patientId: consultation.patientId,
      patientName: consultation.patientName,
      doctor: consultation.doctor,
      dateIso: consultation.dateIso,
      heure: consultation.heure || '09:00',
      reason: consultation.reason,
      diagnostic: consultation.diagnostic ?? '',
      observations: consultation.observations ?? '',
      status: consultation.status || 'À venir',
      rendezVousId: consultation.rendezVousId ?? '',
    }
  }

  if (prefillAppointment) {
    return {
      patientId: prefillAppointment.patientId,
      patientName: prefillAppointment.patientName,
      doctor: prefillAppointment.doctor,
      dateIso: prefillAppointment.dateIso,
      heure: prefillAppointment.heure || '09:00',
      reason: prefillAppointment.motif || '',
      diagnostic: '',
      observations: prefillAppointment.notes || '',
      status: 'En cours',
      rendezVousId: prefillAppointment.id,
    }
  }

  return {
    patientId: patients[0]?.id || '',
    patientName: patients[0]?.nom || '',
    doctor: doctors[0]?.nom || '',
    dateIso: getTodayIsoDate(),
    heure: '09:00',
    reason: '',
    diagnostic: '',
    observations: '',
    status: 'À venir',
    rendezVousId: '',
  }
}

function ConsultationModal({
  consultation,
  prefillAppointment,
  patients,
  doctors,
  appointments,
  onSave,
  onClose,
}) {
  const { notify, confirm, isConfirmOpen } = usePopup()
  const isEditing = Boolean(consultation)
  const [initialForm] = useState(() =>
    createInitialForm(consultation, prefillAppointment, patients, doctors),
  )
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
        'Les informations saisies pour cette consultation ne seront pas conservées si vous fermez cette fenêtre.',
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

  const availableAppointments = useMemo(() => {
    return appointments.filter((rdv) => {
      if (rdv.id === form.rendezVousId) return true
      if (rdv.statut === 'Annulé') return false
      if (form.patientId && rdv.patientId !== form.patientId) return false
      return true
    })
  }, [appointments, form.patientId, form.rendezVousId])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const handlePatientQueryChange = (value) => {
    setPatientQuery(value)
    setIsSuggestionsOpen(true)
    if (form.patientId) {
      setForm((prev) => ({ ...prev, patientId: '', patientName: '', rendezVousId: '' }))
    }
  }

  const handleSelectPatient = (patient) => {
    setForm((prev) => ({
      ...prev,
      patientId: patient.id,
      patientName: patient.nom,
      rendezVousId:
        prev.rendezVousId &&
        appointments.some((rdv) => rdv.id === prev.rendezVousId && rdv.patientId === patient.id)
          ? prev.rendezVousId
          : '',
    }))
    if (errors.patientId) {
      setErrors((prev) => ({ ...prev, patientId: '' }))
    }
    setPatientQuery(`${patient.nom} (${patient.id})`)
    setIsSuggestionsOpen(false)
  }

  const handleSelectAppointment = (rdvId) => {
    handleChange('rendezVousId', rdvId)
    if (!rdvId) return
    const target = appointments.find((item) => item.id === rdvId)
    if (!target) return
    setForm((prev) => ({
      ...prev,
      rendezVousId: target.id,
      patientId: target.patientId,
      patientName: target.patientName,
      doctor: target.doctor,
      dateIso: target.dateIso,
      heure: target.heure,
      reason: prev.reason.trim() ? prev.reason : target.motif,
    }))
    setPatientQuery(`${target.patientName} (${target.patientId})`)
    setErrors((prev) => ({
      ...prev,
      patientId: '',
      doctor: '',
      dateIso: '',
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.patientId) {
      nextErrors.patientId = 'Veuillez sélectionner un patient dans la liste.'
    }
    if (!form.doctor.trim()) {
      nextErrors.doctor = 'Le médecin responsable est requis.'
    }
    if (!form.dateIso) {
      nextErrors.dateIso = 'La date de consultation est requise.'
    }
    if (!form.heure) {
      nextErrors.heure = 'L’heure est requise.'
    }
    if (!form.reason.trim()) {
      nextErrors.reason = 'Le motif de consultation est requis.'
    }
    if (form.status === 'Terminée' && !form.diagnostic.trim()) {
      nextErrors.diagnostic =
        'Veuillez renseigner un diagnostic pour clôturer une consultation terminée.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      notify({
        tone: 'error',
        title: 'Formulaire incomplet',
        message: 'Veuillez corriger les champs signalés avant d’enregistrer.',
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
      reason: form.reason.trim(),
      diagnostic: form.diagnostic.trim(),
      observations: form.observations.trim(),
      status: form.status,
      rendezVousId: form.rendezVousId,
    })
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultation-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleRequestClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="eyebrow">
              {isEditing ? `Modification · ${consultation.id}` : 'Nouvelle consultation'}
            </div>
            <h2 id="consultation-modal-title">
              {isEditing ? 'Modifier la consultation' : 'Enregistrer une consultation'}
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
              <h3 className="form-section-title">1. Identification & rattachement</h3>
              <p className="form-section-desc">
                Associez le patient, le médecin responsable et le rendez-vous éventuel.
              </p>
            </div>

            <div className="form-field autocomplete-field">
              <label htmlFor="consultation-patient-search">
                Patient associé <span className="required-mark">*</span>
              </label>
              <div className="autocomplete-input-wrap">
                <Icon name="recherche" size={16} />
                <input
                  id="consultation-patient-search"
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
                      setForm((prev) => ({
                        ...prev,
                        patientId: '',
                        patientName: '',
                        rendezVousId: '',
                      }))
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

            {selectedPatient && (
              <div className="linked-consultation-card">
                <span className="patient-avatar">{selectedPatient.initials}</span>
                <div className="linked-consultation-info">
                  <strong>
                    {selectedPatient.nom} <span>({selectedPatient.id})</span>
                  </strong>
                  <small>
                    {selectedPatient.dossier || 'Patient enregistré'}
                    {selectedPatient.telephone ? ` · ${selectedPatient.telephone}` : ''}
                  </small>
                </div>
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="consultation-doctor">
                  Médecin concerné <span className="required-mark">*</span>
                </label>
                <select
                  id="consultation-doctor"
                  value={form.doctor}
                  onChange={(event) => handleChange('doctor', event.target.value)}
                  aria-invalid={Boolean(errors.doctor)}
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
                <label htmlFor="consultation-rdv">Rendez-vous lié (optionnel)</label>
                <select
                  id="consultation-rdv"
                  value={form.rendezVousId}
                  onChange={(event) => handleSelectAppointment(event.target.value)}
                >
                  <option value="">Aucun rendez-vous associé</option>
                  {availableAppointments.map((rdv) => (
                    <option key={rdv.id} value={rdv.id}>
                      {rdv.id} · {rdv.patientName} ({formatDisplayDate(rdv.dateIso)} {rdv.heure})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">2. Planification & motif</h3>
              <p className="form-section-desc">
                Précisez la date, l’horaire, l’état d’avancement et le motif de visite.
              </p>
            </div>

            <div className="form-grid-3">
              <div className="form-field">
                <label htmlFor="consultation-date">
                  Date <span className="required-mark">*</span>
                </label>
                <input
                  id="consultation-date"
                  type="date"
                  value={form.dateIso}
                  onChange={(event) => handleChange('dateIso', event.target.value)}
                  aria-invalid={Boolean(errors.dateIso)}
                />
                {errors.dateIso && <span className="form-error">{errors.dateIso}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="consultation-heure">
                  Heure <span className="required-mark">*</span>
                </label>
                <input
                  id="consultation-heure"
                  type="time"
                  value={form.heure}
                  onChange={(event) => handleChange('heure', event.target.value)}
                  aria-invalid={Boolean(errors.heure)}
                />
                {errors.heure && <span className="form-error">{errors.heure}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="consultation-status">Statut</label>
                <select
                  id="consultation-status"
                  value={form.status}
                  onChange={(event) => handleChange('status', event.target.value)}
                >
                  {CONSULTATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="consultation-reason">
                Motif de consultation <span className="required-mark">*</span>
              </label>
              <input
                id="consultation-reason"
                type="text"
                placeholder="Ex. Suivi hypertension, contrôle post-opératoire..."
                value={form.reason}
                onChange={(event) => handleChange('reason', event.target.value)}
                aria-invalid={Boolean(errors.reason)}
              />
              {errors.reason && <span className="form-error">{errors.reason}</span>}
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">3. Bilan clinique</h3>
              <p className="form-section-desc">
                Saisissez le diagnostic retenu et les observations médicales.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="consultation-diagnostic">
                Diagnostic
                {form.status === 'Terminée' && <span className="required-mark">*</span>}
              </label>
              <input
                id="consultation-diagnostic"
                type="text"
                placeholder="Ex. Rhinopharyngite aiguë, tension artérielle stabilisée..."
                value={form.diagnostic}
                onChange={(event) => handleChange('diagnostic', event.target.value)}
                aria-invalid={Boolean(errors.diagnostic)}
              />
              {errors.diagnostic && <span className="form-error">{errors.diagnostic}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="consultation-observations">Observations médicales</label>
              <textarea
                id="consultation-observations"
                rows={3}
                placeholder="Constantes, examen clinique, évolution et recommandations..."
                value={form.observations}
                onChange={(event) => handleChange('observations', event.target.value)}
              />
            </div>
          </section>

          <div className="modal-actions">
            <button className="btn btn-secondary" type="button" onClick={handleRequestClose}>
              Annuler
            </button>
            <button className="btn btn-primary" type="submit">
              <Icon name="valider" size={16} />
              {isEditing ? 'Enregistrer les modifications' : 'Enregistrer la consultation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ConsultationModal

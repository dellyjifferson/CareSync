import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import {
  getTodayIsoDate,
  matchesQueryFields,
} from '../data/consultationsData.js'
import Icon from './Icon.jsx'

function createInitialForm(consultation, prefillAppointment, prefillPatient, patients) {
  const patient = patients.find(
    (item) =>
      item.id ===
      (consultation?.patientId ||
        prefillAppointment?.patientId ||
        prefillPatient?.id),
  ) || patients.find((item) => item.nom === prefillAppointment?.patientName) ||
    (!consultation && !prefillAppointment && !prefillPatient ? patients[0] : null)
  return {
    patientId: patient?.id || '',
    patientName: patient?.nom || prefillAppointment?.patientName || prefillPatient?.nom || '',
    doctor: consultation?.doctor || '',
    telephone: consultation?.telephone || patient?.telephone || '',
    poids: consultation?.poids || '',
    taille: consultation?.taille || '',
    diagnostic: consultation?.diagnostic || '',
    dateIso: consultation?.dateIso || prefillAppointment?.dateIso || getTodayIsoDate(),
  }
}

function ConsultationModal({
  consultation,
  prefillAppointment,
  prefillPatient,
  patients,
  patientsError,
  doctors,
  doctorsError,
  doctorsLoading,
  onSave,
  onClose,
}) {
  const { notify, confirm, isConfirmOpen } = usePopup()
  const isEditing = Boolean(consultation)
  const [initialForm] = useState(() =>
    createInitialForm(consultation, prefillAppointment, prefillPatient, patients),
  )
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const initialPatient = patients.find((item) => item.id === initialForm.patientId)
  const [patientQuery, setPatientQuery] = useState(
    initialPatient
      ? `${initialPatient.nom} (${initialPatient.id})`
      : initialForm.patientName,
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
    if (isConfirmOpen || isSaving) return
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
  }, [isConfirmOpen, isDirty, isSaving, confirm, onClose])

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

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setSubmitError('')
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const handlePatientQueryChange = (value) => {
    setPatientQuery(value)
    setIsSuggestionsOpen(true)
    if (form.patientId) {
      setForm((prev) => ({
        ...prev,
        patientId: '',
        patientName: '',
        telephone: '',
      }))
    }
  }

  const handleSelectPatient = (patient) => {
    setForm((prev) => ({
      ...prev,
      patientId: patient.id,
      patientName: patient.nom,
      telephone: patient.telephone,
    }))
    if (errors.patientId) {
      setErrors((prev) => ({ ...prev, patientId: '' }))
    }
    setPatientQuery(`${patient.nom} (${patient.id})`)
    setIsSuggestionsOpen(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.patientId) {
      nextErrors.patientId = 'Veuillez sélectionner un patient dans la liste.'
    }
    if (!form.doctor.trim()) {
      nextErrors.doctor = 'Le médecin responsable est requis.'
    } else if (
      !doctors.some((doctor) => doctor.nom === form.doctor) &&
      !(isEditing && form.doctor === initialForm.doctor)
    ) {
      nextErrors.doctor = 'Veuillez sélectionner un médecin de la liste.'
    }
    if (!form.telephone.trim()) {
      nextErrors.telephone = 'Le téléphone est requis par la base de données.'
    } else if (form.telephone.trim().length > 15) {
      nextErrors.telephone = 'Le téléphone ne peut pas dépasser 15 caractères.'
    }
    if (!form.dateIso) {
      nextErrors.dateIso = 'La date de consultation est requise.'
    }
    if (form.poids && (!Number.isFinite(Number(form.poids)) || Number(form.poids) < 0)) {
      nextErrors.poids = 'Saisissez un poids valide.'
    }
    if (form.taille && (!Number.isFinite(Number(form.taille)) || Number(form.taille) < 0)) {
      nextErrors.taille = 'Saisissez une taille valide.'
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

    setIsSaving(true)
    setSubmitError('')
    try {
      await onSave({
        patientId: form.patientId,
        patientName: selectedPatient?.nom || form.patientName,
        telephone: form.telephone.trim(),
        doctor: form.doctor.trim(),
        poids: form.poids,
        taille: form.taille,
        diagnostic: form.diagnostic.trim(),
        dateIso: form.dateIso,
      })
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setIsSaving(false)
    }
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
              {isEditing ? `Modification · #${consultation.id}` : 'Nouvelle consultation'}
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
            disabled={isSaving}
          >
            <Icon name="fermer" size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          {submitError && (
            <div className="module-error-banner" role="alert">
              {submitError}
            </div>
          )}

          {patients.length === 0 && (
            <div className="module-error-banner" role="alert">
              {patientsError
                ? `Impossible de charger les patients : ${patientsError}`
                : 'Aucun patient n’est enregistré dans la base. Créez d’abord une fiche patient pour pouvoir enregistrer une consultation.'}
            </div>
          )}

          {prefillAppointment && (
            <div className="form-hint">
              Les informations du rendez-vous local ont été préremplies; la consultation sera
              enregistrée séparément dans la base.
            </div>
          )}
          {prefillPatient && !prefillAppointment && (
            <div className="form-hint">
              Le patient {prefillPatient.nom} a été sélectionné depuis sa fiche.
            </div>
          )}

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">1. Patient & médecin</h3>
              <p className="form-section-desc">
                Ces champs sont enregistrés dans la fiche de consultation.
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
                        telephone: '',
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
                  disabled={doctorsLoading || (doctors.length === 0 && !isEditing)}
                >
                  <option value="">
                    {doctorsLoading ? 'Chargement des médecins…' : 'Sélectionner un médecin'}
                  </option>
                  {form.doctor && !doctors.some((doctor) => doctor.nom === form.doctor) && (
                    <option value={form.doctor}>{form.doctor} (médecin actuel)</option>
                  )}
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.nom}>
                      {doctor.nom}
                    </option>
                  ))}
                </select>
                {errors.doctor && <span className="form-error">{errors.doctor}</span>}
                {doctorsError && (
                  <span className="form-error" role="alert">
                    Impossible de charger les médecins : {doctorsError}
                  </span>
                )}
                {!doctorsLoading && !doctorsError && doctors.length === 0 && (
                  <span className="form-error" role="alert">
                    Aucun médecin n’est disponible dans les comptes enregistrés.
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="consultation-telephone">
                  Téléphone <span className="required-mark">*</span>
                </label>
                <input
                  id="consultation-telephone"
                  type="tel"
                  maxLength={15}
                  autoComplete="tel"
                  value={form.telephone}
                  onChange={(event) => handleChange('telephone', event.target.value)}
                  aria-invalid={Boolean(errors.telephone)}
                />
                {errors.telephone && <span className="form-error">{errors.telephone}</span>}
              </div>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">2. Date & mesures</h3>
              <p className="form-section-desc">
                La date est enregistrée sans heure; les mesures sont facultatives.
              </p>
            </div>

            <div className="form-grid-2">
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
                <label htmlFor="consultation-poids">Poids (kg)</label>
                <input
                  id="consultation-poids"
                  type="number"
                  min="0"
                  step="any"
                  value={form.poids}
                  onChange={(event) => handleChange('poids', event.target.value)}
                  aria-invalid={Boolean(errors.poids)}
                />
                {errors.poids && <span className="form-error">{errors.poids}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="consultation-taille">Taille (cm)</label>
                <input
                  id="consultation-taille"
                  type="number"
                  min="0"
                  step="any"
                  value={form.taille}
                  onChange={(event) => handleChange('taille', event.target.value)}
                  aria-invalid={Boolean(errors.taille)}
                />
                {errors.taille && <span className="form-error">{errors.taille}</span>}
              </div>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">3. Diagnostic</h3>
              <p className="form-section-desc">
                Saisissez le diagnostic associé à cette consultation.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="consultation-diagnostic">Diagnostic</label>
              <textarea
                id="consultation-diagnostic"
                rows={4}
                placeholder="Diagnostic établi lors de la consultation..."
                value={form.diagnostic}
                onChange={(event) => handleChange('diagnostic', event.target.value)}
              />
            </div>
          </section>

          <div className="modal-actions">
            <button
              className="btn btn-secondary"
              type="button"
              onClick={handleRequestClose}
              disabled={isSaving}
            >
              Annuler
            </button>
            <button
              className="btn btn-primary"
              type="submit"
              disabled={
                isSaving ||
                patients.length === 0 ||
                (doctors.length === 0 && !isEditing) ||
                (doctorsLoading && !isEditing)
              }
            >
              <Icon name="valider" size={16} />
              {isSaving
                ? 'Enregistrement…'
                : isEditing
                  ? 'Enregistrer les modifications'
                  : 'Enregistrer la consultation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ConsultationModal

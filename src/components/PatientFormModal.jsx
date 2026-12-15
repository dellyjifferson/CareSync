import { useCallback, useEffect, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import Icon from './Icon.jsx'
import { createPatient, updatePatient } from '../api/patientApi.js'

function getTodayIsoDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function createInitialForm(patient) {
  return {
    Nom: patient?.Nom ?? '',
    Prenom: patient?.Prenom ?? '',
    Sexe: patient?.Sexe ?? '',
    Tel: patient?.Tel ?? '',
    Adresse: patient?.Adresse ?? '',
    Email: patient?.Email ?? '',
    Date_enregistrement: patient?.Date_enregistrement
      ? patient.Date_enregistrement.slice(0, 10)
      : patient
        ? ''
        : getTodayIsoDate(),
  }
}

function PatientFormModal({ patient = null, onSaved, onClose }) {
  const { notify, confirm, isConfirmOpen } = usePopup()
  const isEditing = Boolean(patient)
  const [initialForm] = useState(() => createInitialForm(patient))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const isDirty = Object.keys(initialForm).some(
    (field) => form[field] !== initialForm[field],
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
        'Les informations saisies pour ce patient ne seront pas conservées si vous fermez cette fenêtre.',
      confirmLabel: 'Quitter sans enregistrer',
      cancelLabel: 'Continuer la saisie',
      tone: 'warning',
      icon: 'alerte',
    })
    if (confirmed) onClose()
  }, [confirm, isConfirmOpen, isDirty, isSaving, onClose])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isConfirmOpen) handleRequestClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleRequestClose, isConfirmOpen])

  const handleChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: '' }))
    setSubmitError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isEditing && !isDirty) {
      notify({
        tone: 'info',
        title: 'Aucune modification',
        message: 'Aucune information n’a changé dans cette fiche.',
        record: false,
      })
      onClose()
      return
    }

    const normalized = {
      Nom: form.Nom.trim(),
      Prenom: form.Prenom.trim(),
      Sexe: form.Sexe.trim(),
      Tel: form.Tel.trim(),
      Adresse: form.Adresse.trim(),
      Email: form.Email.trim(),
      Date_enregistrement: form.Date_enregistrement,
    }
    const nextErrors = {}

    if (!normalized.Nom) nextErrors.Nom = 'Le nom est obligatoire.'
    if (!normalized.Prenom) nextErrors.Prenom = 'Le prénom est obligatoire.'
    if (normalized.Nom.length > 50) nextErrors.Nom = 'Le nom ne peut pas dépasser 50 caractères.'
    if (normalized.Prenom.length > 50) {
      nextErrors.Prenom = 'Le prénom ne peut pas dépasser 50 caractères.'
    }
    if (normalized.Tel.length > 20) {
      nextErrors.Tel = 'Le téléphone ne peut pas dépasser 20 caractères.'
    }
    if (normalized.Adresse.length > 100) {
      nextErrors.Adresse = 'L’adresse ne peut pas dépasser 100 caractères.'
    }
    if (normalized.Email.length > 50) {
      nextErrors.Email = 'Le courriel ne peut pas dépasser 50 caractères.'
    } else if (normalized.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.Email)) {
      nextErrors.Email = 'Veuillez saisir une adresse courriel valide.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      notify({
        tone: 'error',
        title: 'Formulaire invalide',
        message: 'Veuillez vérifier les informations signalées.',
        record: false,
      })
      return
    }

    const payload = {
      Nom: normalized.Nom,
      Prenom: normalized.Prenom,
      Sexe: normalized.Sexe || null,
      Tel: normalized.Tel || null,
      Adresse: normalized.Adresse || null,
      Email: normalized.Email || null,
      ...(isEditing
        ? { Date_enregistrement: normalized.Date_enregistrement || null }
        : normalized.Date_enregistrement && {
            Date_enregistrement: normalized.Date_enregistrement,
          }),
    }

    setIsSaving(true)
    setSubmitError('')
    try {
      const savedPatient = isEditing
        ? await updatePatient(patient.Id_Patient, payload)
        : await createPatient(payload)
      notify({
        tone: 'success',
        title: isEditing ? 'Fiche patient mise à jour' : 'Patient enregistré',
        message: isEditing
          ? `La fiche de ${savedPatient.Prenom} ${savedPatient.Nom} a été modifiée.`
          : `La fiche de ${savedPatient.Prenom} ${savedPatient.Nom} a été créée.`,
      })
      onSaved(savedPatient)
    } catch (requestError) {
      setSubmitError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="patient-form-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleRequestClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="eyebrow">
              {isEditing ? `Modification · #${patient.Id_Patient}` : 'Nouveau patient'}
            </div>
            <h2 id="patient-form-title">
              {isEditing ? 'Modifier le patient' : 'Ajouter un patient'}
            </h2>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Fermer le formulaire"
            onClick={handleRequestClose}
            disabled={isSaving}
          >
            <Icon name="fermer" size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">1. Identité du patient</h3>
              <p className="form-section-desc">
                Renseignez le nom, le prénom et les informations d’enregistrement.
              </p>
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="patient-nom">
                  Nom <span className="required-mark">*</span>
                </label>
                <input
                  id="patient-nom"
                  type="text"
                  maxLength={50}
                  autoComplete="family-name"
                  value={form.Nom}
                  onChange={(event) => handleChange('Nom', event.target.value)}
                  aria-invalid={Boolean(errors.Nom)}
                  aria-describedby={errors.Nom ? 'patient-nom-error' : undefined}
                />
                {errors.Nom && (
                  <span className="form-error" id="patient-nom-error">
                    {errors.Nom}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="patient-prenom">
                  Prénom <span className="required-mark">*</span>
                </label>
                <input
                  id="patient-prenom"
                  type="text"
                  maxLength={50}
                  autoComplete="given-name"
                  value={form.Prenom}
                  onChange={(event) => handleChange('Prenom', event.target.value)}
                  aria-invalid={Boolean(errors.Prenom)}
                  aria-describedby={errors.Prenom ? 'patient-prenom-error' : undefined}
                />
                {errors.Prenom && (
                  <span className="form-error" id="patient-prenom-error">
                    {errors.Prenom}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="patient-sexe">Sexe</label>
                <select
                  id="patient-sexe"
                  value={form.Sexe}
                  onChange={(event) => handleChange('Sexe', event.target.value)}
                  aria-invalid={Boolean(errors.Sexe)}
                  aria-describedby={errors.Sexe ? 'patient-sexe-error' : undefined}
                >
                  <option value="Masculin">Masculin</option>
                  <option value="Feminin">Feminin</option>
                  <option value="">Non Defini</option>
                </select>
                {errors.Sexe && (
                  <span className="form-error" id="patient-sexe-error">
                    {errors.Sexe}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="patient-date-enregistrement">Date d’enregistrement</label>
                <input
                  id="patient-date-enregistrement"
                  type="date"
                  value={form.Date_enregistrement}
                  onChange={(event) =>
                    handleChange('Date_enregistrement', event.target.value)
                  }
                />
              </div>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">2. Coordonnées</h3>
              <p className="form-section-desc">
                Les coordonnées sont facultatives et enregistrées dans la fiche patient.
              </p>
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="patient-tel">Téléphone</label>
                <input
                  id="patient-tel"
                  type="tel"
                  maxLength={20}
                  autoComplete="tel"
                  value={form.Tel}
                  onChange={(event) => handleChange('Tel', event.target.value)}
                  aria-invalid={Boolean(errors.Tel)}
                  aria-describedby={errors.Tel ? 'patient-tel-error' : undefined}
                />
                {errors.Tel && (
                  <span className="form-error" id="patient-tel-error">
                    {errors.Tel}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="patient-email">Courriel</label>
                <input
                  id="patient-email"
                  type="email"
                  maxLength={50}
                  autoComplete="email"
                  value={form.Email}
                  onChange={(event) => handleChange('Email', event.target.value)}
                  aria-invalid={Boolean(errors.Email)}
                  aria-describedby={errors.Email ? 'patient-email-error' : undefined}
                />
                {errors.Email && (
                  <span className="form-error" id="patient-email-error">
                    {errors.Email}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="patient-adresse">Adresse</label>
                <input
                  id="patient-adresse"
                  type="text"
                  maxLength={100}
                  autoComplete="street-address"
                  value={form.Adresse}
                  onChange={(event) => handleChange('Adresse', event.target.value)}
                  aria-invalid={Boolean(errors.Adresse)}
                  aria-describedby={errors.Adresse ? 'patient-adresse-error' : undefined}
                />
                {errors.Adresse && (
                  <span className="form-error" id="patient-adresse-error">
                    {errors.Adresse}
                  </span>
                )}
              </div>
            </div>
          </section>

          {submitError && (
            <div className="module-error-banner" role="alert">
              {submitError}
            </div>
          )}

          <div className="modal-actions">
            <button
              className="btn btn-secondary"
              type="button"
              onClick={handleRequestClose}
              disabled={isSaving}
            >
              Annuler
            </button>
            <button className="btn btn-primary" type="submit" disabled={isSaving}>
              <Icon name="valider" size={16} />
              {isSaving
                ? 'Enregistrement…'
                : isEditing
                  ? 'Enregistrer les modifications'
                  : 'Enregistrer le patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default PatientFormModal

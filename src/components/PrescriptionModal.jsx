import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import Icon from './Icon.jsx'

function createInitialForm(prescription, consultations) {
  if (prescription) {
    return {
      consultationId: prescription.consultationId,
      texte: prescription.texte,
    }
  }

  return {
    consultationId: consultations[0]?.id || '',
    texte: '',
  }
}

function PrescriptionModal({ prescription, consultations, onSave, onClose }) {
  const { notify, confirm, isConfirmOpen } = usePopup()
  const isEditing = Boolean(prescription)
  const [initialForm] = useState(() => createInitialForm(prescription, consultations))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const initialConsultation = consultations.find((item) => item.id === initialForm.consultationId)
  const [patientQuery, setPatientQuery] = useState(
    initialConsultation
      ? `${initialConsultation.patientName} (Consultation #${initialConsultation.id})`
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
    if (isConfirmOpen || isSaving) return
    if (!isDirty) {
      onClose()
      return
    }
    const confirmed = await confirm({
      eyebrow: 'Modifications non enregistrées',
      title: 'Quitter sans enregistrer ?',
      message:
        'Les informations saisies pour cette prescription ne seront pas conservées si vous fermez cette fenêtre.',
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

  const selectedConsultation = consultations.find((item) => item.id === form.consultationId)

  const matchingConsultations = useMemo(() => {
    const selectedLabel = selectedConsultation
      ? `${selectedConsultation.patientName} (Consultation #${selectedConsultation.id})`
      : ''
    if (selectedConsultation && patientQuery === selectedLabel) {
      return consultations.slice(0, 6)
    }

    const query = patientQuery
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('fr')
    if (!query) return consultations.slice(0, 6)
    const queryTokens = query.split(/[\s.,'’()/-]+/).filter(Boolean)
    return consultations
      .filter((item) => {
        const fields = [item.patientName, item.patientId, item.id].map((value) =>
          value
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase('fr'),
        )
        if (fields.some((field) => field.startsWith(query))) {
          return true
        }
        if (queryTokens.length === 0) return false
        const words = fields.flatMap((field) => field.split(/[\s.,'’()/-]+/).filter(Boolean))
        return queryTokens.every((token) =>
          words.some((word) => word.startsWith(token)),
        )
      })
      .slice(0, 6)
  }, [consultations, patientQuery, selectedConsultation])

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
    if (form.consultationId) {
      handleChange('consultationId', '')
    }
  }

  const handleSelectConsultation = (consultation) => {
    handleChange('consultationId', consultation.id)
    setPatientQuery(`${consultation.patientName} (Consultation #${consultation.id})`)
    setIsSuggestionsOpen(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.consultationId) {
      nextErrors.consultationId = 'Veuillez sélectionner une consultation enregistrée.'
    }
    if (!form.texte.trim()) {
      nextErrors.texte = 'Le texte de la prescription est requis.'
    } else if (form.texte.trim().length > 250) {
      nextErrors.texte = 'La prescription ne peut pas dépasser 250 caractères.'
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

    if (isEditing && !isDirty) {
      onClose()
      return
    }

    setIsSaving(true)
    setSubmitError('')
    try {
      await onSave({
        consultationId: form.consultationId,
        texte: form.texte.trim(),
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
      aria-labelledby="prescription-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleRequestClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="eyebrow">
              {isEditing
                ? `Modification · consultation #${prescription.consultationId}`
                : 'Nouvelle prescription'}
            </div>
            <h2 id="prescription-modal-title">
              {isEditing ? 'Modifier la prescription' : 'Ajouter une prescription'}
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

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">1. Consultation associée</h3>
              <p className="form-section-desc">
                La prescription sera enregistrée sur cette consultation.
              </p>
            </div>

            <div className="form-field autocomplete-field">
              <label htmlFor="prescription-patient-search">
                Patient / consultation liée <span className="required-mark">*</span>
              </label>
              <div className="autocomplete-input-wrap">
                <Icon name="recherche" size={16} />
                <input
                  id="prescription-patient-search"
                  type="text"
                  autoComplete="off"
                  placeholder="Rechercher un patient ou un numéro de consultation..."
                  value={patientQuery}
                  disabled={isEditing}
                  onFocus={() => {
                    if (isEditing) return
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
                  aria-invalid={Boolean(errors.consultationId)}
                  aria-expanded={isSuggestionsOpen}
                  aria-autocomplete="list"
                />
                {patientQuery && (
                  <button
                    className="input-clear-btn"
                    type="button"
                    aria-label="Effacer le patient"
                    disabled={isEditing}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setPatientQuery('')
                      handleChange('consultationId', '')
                      setIsSuggestionsOpen(true)
                    }}
                  >
                    <Icon name="fermer" size={13} />
                  </button>
                )}
              </div>

              {isSuggestionsOpen && (
                <div className="autocomplete-dropdown" role="listbox">
                  {matchingConsultations.length > 0 ? (
                    matchingConsultations.map((consultation) => (
                      <button
                        key={consultation.id}
                        type="button"
                        role="option"
                        aria-selected={consultation.id === form.consultationId}
                        className={`autocomplete-option${
                          consultation.id === form.consultationId ? ' is-selected' : ''
                        }`}
                        onMouseDown={(event) => {
                          event.preventDefault()
                          handleSelectConsultation(consultation)
                        }}
                      >
                        <span className="patient-avatar">{consultation.initials}</span>
                        <span className="autocomplete-option-text">
                          <strong>
                            {consultation.patientName || 'Patient'}{' '}
                            <small>(#{consultation.patientId})</small>
                          </strong>
                          <span>
                            Consultation #{consultation.id} · {consultation.doctor}
                            {consultation.dateIso ? ` · ${consultation.dateIso}` : ''}
                          </span>
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="autocomplete-empty">
                      Aucun patient ou consultation trouvé pour « {patientQuery} ».
                    </div>
                  )}
                </div>
              )}

              {errors.consultationId && (
                <span className="form-error">{errors.consultationId}</span>
              )}
            </div>

            {selectedConsultation && (
              <div className="linked-consultation-card">
                <span className="patient-avatar">
                  {selectedConsultation.patientName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toLocaleUpperCase('fr'))
                    .join('')}
                </span>
                <div className="linked-consultation-info">
                  <strong>
                    {selectedConsultation.patientName || 'Patient'}{' '}
                    <span>(#{selectedConsultation.patientId})</span>
                  </strong>
                  <small>
                    Consultation #{selectedConsultation.id} · {selectedConsultation.doctor}
                  </small>
                </div>
              </div>
            )}
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">2. Texte de la prescription</h3>
              <p className="form-section-desc">
                Un texte de 250 caractères maximum est enregistré pour cette consultation.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="prescription-texte">
                Prescription <span className="required-mark">*</span>
              </label>
              <textarea
                id="prescription-texte"
                rows={5}
                maxLength={250}
                placeholder="Médicament, posologie, durée et recommandations..."
                value={form.texte}
                onChange={(event) => handleChange('texte', event.target.value)}
                aria-invalid={Boolean(errors.texte)}
              />
              <span className="form-hint">{form.texte.length}/250 caractères</span>
              {errors.texte && <span className="form-error">{errors.texte}</span>}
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
              disabled={isSaving || consultations.length === 0}
            >
              <Icon name="valider" size={16} />
              {isSaving
                ? 'Enregistrement…'
                : isEditing
                  ? 'Enregistrer les modifications'
                  : 'Ajouter la prescription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default PrescriptionModal

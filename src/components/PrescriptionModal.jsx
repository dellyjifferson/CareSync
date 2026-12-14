import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { PRESCRIPTION_STATUSES, getTodayIsoDate } from '../data/prescriptionsData.js'
import Icon from './Icon.jsx'

function createInitialForm(prescription, consultations) {
  if (prescription) {
    return {
      consultationId: prescription.consultationId,
      medicament: prescription.medicament,
      posologie: prescription.posologie,
      duree: prescription.duree,
      datePrescription: prescription.datePrescription,
      statut: prescription.statut,
      instructions: prescription.instructions ?? '',
    }
  }

  return {
    consultationId: consultations[0]?.id || '',
    medicament: '',
    posologie: '',
    duree: '',
    datePrescription: getTodayIsoDate(),
    statut: 'Active',
    instructions: '',
  }
}

function PrescriptionModal({ prescription, consultations, onSave, onClose }) {
  const { notify, confirm, isConfirmOpen } = usePopup()
  const isEditing = Boolean(prescription)
  const [initialForm] = useState(() => createInitialForm(prescription, consultations))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})

  const initialConsultation = consultations.find((item) => item.id === initialForm.consultationId)
  const [patientQuery, setPatientQuery] = useState(
    initialConsultation
      ? `${initialConsultation.patientName} (${initialConsultation.id})`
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
        'Les informations saisies pour cette prescription ne seront pas conservées si vous fermez cette fenêtre.',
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

  const selectedConsultation = consultations.find((item) => item.id === form.consultationId)

  const matchingConsultations = useMemo(() => {
    const selectedLabel = selectedConsultation
      ? `${selectedConsultation.patientName} (${selectedConsultation.id})`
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
    setPatientQuery(`${consultation.patientName} (${consultation.id})`)
    setIsSuggestionsOpen(false)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.consultationId) {
      nextErrors.consultationId =
        'Veuillez rechercher et sélectionner un patient / une consultation.'
    }
    if (!form.medicament.trim()) {
      nextErrors.medicament = 'Le nom du médicament est requis.'
    }
    if (!form.posologie.trim()) {
      nextErrors.posologie = 'La posologie est requise.'
    }
    if (!form.duree.trim()) {
      nextErrors.duree = 'La durée du traitement est requise.'
    }
    if (!form.datePrescription) {
      nextErrors.datePrescription = 'La date de prescription est requise.'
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
      consultationId: form.consultationId,
      medicament: form.medicament.trim(),
      posologie: form.posologie.trim(),
      duree: form.duree.trim(),
      datePrescription: form.datePrescription,
      statut: form.statut,
      instructions: form.instructions.trim(),
    })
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
              {isEditing ? `Modification · ${prescription.id}` : 'Nouvelle prescription'}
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
          >
            <Icon name="fermer" size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">1. Patient & consultation associée</h3>
              <p className="form-section-desc">
                Reliez l’ordonnance au dossier de consultation concerné.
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
                  placeholder="Saisir le nom du patient, son ID ou le n° de consultation..."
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
                  aria-invalid={Boolean(errors.consultationId)}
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
                            {consultation.patientName} <small>({consultation.patientId})</small>
                          </strong>
                          <span>
                            {consultation.id} · {consultation.doctor} · {consultation.reason}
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
                <span className="patient-avatar">{selectedConsultation.initials}</span>
                <div className="linked-consultation-info">
                  <strong>
                    {selectedConsultation.patientName}{' '}
                    <span>({selectedConsultation.patientId})</span>
                  </strong>
                  <small>
                    {selectedConsultation.id} · {selectedConsultation.doctor} ·{' '}
                    {selectedConsultation.reason}
                  </small>
                </div>
              </div>
            )}
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">2. Traitement & posologie</h3>
              <p className="form-section-desc">
                Indiquez la spécialité prescrite, la fréquence d’administration et la durée.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="prescription-medicament">
                Médicament <span className="required-mark">*</span>
              </label>
              <input
                id="prescription-medicament"
                type="text"
                placeholder="Ex. Amoxicilline 500 mg"
                value={form.medicament}
                onChange={(event) => handleChange('medicament', event.target.value)}
                aria-invalid={Boolean(errors.medicament)}
              />
              {errors.medicament && <span className="form-error">{errors.medicament}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="prescription-posologie">
                Posologie <span className="required-mark">*</span>
              </label>
              <input
                id="prescription-posologie"
                type="text"
                placeholder="Ex. 1 comprimé matin et soir pendant les repas"
                value={form.posologie}
                onChange={(event) => handleChange('posologie', event.target.value)}
                aria-invalid={Boolean(errors.posologie)}
              />
              {errors.posologie && <span className="form-error">{errors.posologie}</span>}
            </div>

            <div className="form-grid-3">
              <div className="form-field">
                <label htmlFor="prescription-duree">
                  Durée <span className="required-mark">*</span>
                </label>
                <input
                  id="prescription-duree"
                  type="text"
                  placeholder="Ex. 7 jours"
                  value={form.duree}
                  onChange={(event) => handleChange('duree', event.target.value)}
                  aria-invalid={Boolean(errors.duree)}
                />
                {errors.duree && <span className="form-error">{errors.duree}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="prescription-date">
                  Date <span className="required-mark">*</span>
                </label>
                <input
                  id="prescription-date"
                  type="date"
                  value={form.datePrescription}
                  onChange={(event) => handleChange('datePrescription', event.target.value)}
                  aria-invalid={Boolean(errors.datePrescription)}
                />
                {errors.datePrescription && (
                  <span className="form-error">{errors.datePrescription}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="prescription-statut">Statut</label>
                <select
                  id="prescription-statut"
                  value={form.statut}
                  onChange={(event) => handleChange('statut', event.target.value)}
                >
                  {PRESCRIPTION_STATUSES.map((status) => (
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
              <h3 className="form-section-title">3. Recommandations complémentaires</h3>
            </div>

            <div className="form-field">
              <label htmlFor="prescription-instructions">Instructions / recommandations</label>
              <textarea
                id="prescription-instructions"
                rows={3}
                placeholder="Précautions d’emploi, recommandations alimentaires ou suivi..."
                value={form.instructions}
                onChange={(event) => handleChange('instructions', event.target.value)}
              />
            </div>
          </section>

          <div className="modal-actions">
            <button className="btn btn-secondary" type="button" onClick={handleRequestClose}>
              Annuler
            </button>
            <button className="btn btn-primary" type="submit">
              <Icon name="valider" size={16} />
              {isEditing ? 'Enregistrer les modifications' : 'Ajouter la prescription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default PrescriptionModal

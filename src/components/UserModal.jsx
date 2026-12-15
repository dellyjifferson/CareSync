import { useCallback, useEffect, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { ROLES } from '../data/usersData.js'
import Icon from './Icon.jsx'

function UserModal({ user, users, isCurrentUser, onSave, onClose }) {
  const { notify, confirm, isConfirmOpen } = usePopup()
  const isEditing = Boolean(user)
  const [initialForm] = useState(() => ({
    nom: user?.nom ?? '',
    role: user?.role ?? 'Secrétaire',
    motDePasse: '',
  }))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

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
        'Les informations saisies pour ce compte ne seront pas conservées si vous fermez cette fenêtre.',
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
        handleRequestClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleRequestClose, isConfirmOpen])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nomUtilisateur = form.nom.trim()
    const nextErrors = {}

    if (!nomUtilisateur) {
      nextErrors.nom = 'Le nom d’utilisateur est requis.'
    } else if (nomUtilisateur.length > 50) {
      nextErrors.nom = 'Le nom d’utilisateur ne peut pas dépasser 50 caractères.'
    } else if (
      users.some(
        (item) =>
          item.nom.toLocaleLowerCase('fr') === nomUtilisateur.toLocaleLowerCase('fr') &&
          item.id !== user?.id,
      )
    ) {
      nextErrors.nom = 'Ce nom d’utilisateur est déjà utilisé.'
    }
    if (
      (!isEditing || form.motDePasse) &&
      (form.motDePasse.length < 6 || !form.motDePasse.trim())
    ) {
      nextErrors.motDePasse = 'Le mot de passe doit contenir au moins 6 caractères.'
    } else if (form.motDePasse.length > 100) {
      nextErrors.motDePasse = 'Le mot de passe ne peut pas dépasser 100 caractères.'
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

    if (isEditing && !isDirty) {
      onClose()
      return
    }

    setIsSaving(true)
    try {
      await onSave({
        nom: nomUtilisateur,
        role: isCurrentUser ? user.role : form.role,
        ...(form.motDePasse && { motDePasse: form.motDePasse }),
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleRequestClose()
      }}
    >
      <div className="modal-card modal-card-compact">
        <div className="modal-header">
          <div>
            <div className="eyebrow">
              {isEditing ? `Modification · ${user.id}` : 'Nouveau compte'}
            </div>
            <h2 id="user-modal-title">
              {isEditing ? 'Modifier le compte' : 'Créer un compte'}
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
              <h3 className="form-section-title">1. Identité du collaborateur</h3>
            </div>

            <div className="form-field">
              <label htmlFor="user-nom">
                Nom d’utilisateur <span className="required-mark">*</span>
              </label>
              <input
                id="user-nom"
                type="text"
                maxLength={50}
                autoComplete="username"
                placeholder="Ex. med"
                value={form.nom}
                onChange={(event) => handleChange('nom', event.target.value)}
                aria-invalid={Boolean(errors.nom)}
                disabled={isSaving}
              />
              {errors.nom && <span className="form-error">{errors.nom}</span>}
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3 className="form-section-title">2. Habilitations & sécurité</h3>
            </div>

            <div className="form-field">
              <label htmlFor="user-role">Rôle</label>
              <select
                id="user-role"
                value={form.role}
                onChange={(event) => handleChange('role', event.target.value)}
                disabled={isCurrentUser || isSaving}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              {isCurrentUser && (
                <span className="form-hint">Vous ne pouvez pas modifier votre propre rôle.</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="user-password">
                {isEditing ? 'Nouveau mot de passe' : 'Mot de passe'}
                {!isEditing && <span className="required-mark">*</span>}
              </label>
              <input
                id="user-password"
                type="password"
                autoComplete="new-password"
                maxLength={100}
                placeholder={isEditing ? 'Laisser vide pour conserver l’actuel' : '6 caractères minimum'}
                value={form.motDePasse}
                onChange={(event) => handleChange('motDePasse', event.target.value)}
                aria-invalid={Boolean(errors.motDePasse)}
                disabled={isSaving}
              />
              {errors.motDePasse && <span className="form-error">{errors.motDePasse}</span>}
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
            <button className="btn btn-primary" type="submit" disabled={isSaving}>
              <Icon name="valider" size={16} />
              {isSaving ? 'Enregistrement…' : isEditing ? 'Enregistrer' : 'Créer le compte'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default UserModal

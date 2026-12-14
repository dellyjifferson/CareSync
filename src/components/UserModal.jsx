import { useCallback, useEffect, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { ROLES } from '../data/usersData.js'
import Icon from './Icon.jsx'

function UserModal({ user, users, isCurrentUser, onSave, onClose }) {
  const { notify, confirm, isConfirmOpen } = usePopup()
  const isEditing = Boolean(user)
  const [initialForm] = useState(() => ({
    nom: user?.nom ?? '',
    email: user?.email ?? '',
    role: user?.role ?? 'Secrétaire',
    motDePasse: '',
  }))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})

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
        'Les informations saisies pour ce compte ne seront pas conservées si vous fermez cette fenêtre.',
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

  const handleSubmit = (event) => {
    event.preventDefault()
    const email = form.email.trim().toLowerCase()
    const nextErrors = {}

    if (!form.nom.trim()) {
      nextErrors.nom = 'Le nom complet est requis.'
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      nextErrors.email = 'Veuillez saisir une adresse courriel valide.'
    } else if (
      users.some((item) => item.email.toLowerCase() === email && item.id !== user?.id)
    ) {
      nextErrors.email = 'Cette adresse courriel est déjà utilisée.'
    }
    if ((!isEditing || form.motDePasse) && (form.motDePasse.length < 6 || !form.motDePasse.trim())) {
      nextErrors.motDePasse = 'Le mot de passe doit contenir au moins 6 caractères.'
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

    onSave({
      nom: form.nom.trim(),
      email,
      role: isCurrentUser ? user.role : form.role,
      ...(form.motDePasse && { motDePasse: form.motDePasse }),
    })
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
                Nom complet <span className="required-mark">*</span>
              </label>
              <input
                id="user-nom"
                type="text"
                placeholder="Ex. Marie Joseph"
                value={form.nom}
                onChange={(event) => handleChange('nom', event.target.value)}
                aria-invalid={Boolean(errors.nom)}
              />
              {errors.nom && <span className="form-error">{errors.nom}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="user-email">
                Adresse courriel <span className="required-mark">*</span>
              </label>
              <input
                id="user-email"
                type="email"
                placeholder="nom@caresync.ht"
                value={form.email}
                onChange={(event) => handleChange('email', event.target.value)}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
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
                disabled={isCurrentUser}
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
                placeholder={isEditing ? 'Laisser vide pour conserver l’actuel' : '6 caractères minimum'}
                value={form.motDePasse}
                onChange={(event) => handleChange('motDePasse', event.target.value)}
                aria-invalid={Boolean(errors.motDePasse)}
              />
              {errors.motDePasse && <span className="form-error">{errors.motDePasse}</span>}
            </div>
          </section>

          <div className="modal-actions">
            <button className="btn btn-secondary" type="button" onClick={handleRequestClose}>
              Annuler
            </button>
            <button className="btn btn-primary" type="submit">
              <Icon name="valider" size={16} />
              {isEditing ? 'Enregistrer' : 'Créer le compte'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default UserModal

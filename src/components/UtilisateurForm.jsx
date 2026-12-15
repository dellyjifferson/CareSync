import { useState } from 'react'
import { ROLES } from '../roles.js'

// Formulaire d'ajout (compte = null) ou de modification d'un compte utilisateur.
function UtilisateurForm({ compte, estMonCompte, onEnregistrer, onAnnuler }) {
  const [form, setForm] = useState({
    nomUtilisateur: compte?.nomUtilisateur ?? '',
    role: compte?.role ?? '',
    motPasse: '',
  })
  const [erreur, setErreur] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  function changer(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.nomUtilisateur.trim() || !form.role) {
      setErreur('Le nom d’utilisateur et le rôle sont obligatoires.')
      return
    }
    // Mot de passe obligatoire à la création ; à la modification, vide = inchangé.
    if ((!compte || form.motPasse) && form.motPasse.trim().length < 6) {
      setErreur('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }

    setEnvoiEnCours(true)
    try {
      await onEnregistrer({ ...form, nomUtilisateur: form.nomUtilisateur.trim() })
    } catch (err) {
      setErreur(err.message)
      setEnvoiEnCours(false)
    }
  }

  return (
    <form className="formulaire" onSubmit={handleSubmit} noValidate>
      <div className="grille">
        <label>
          Nom d’utilisateur *
          <input name="nomUtilisateur" value={form.nomUtilisateur} onChange={changer} maxLength={50} autoFocus />
        </label>
        <label>
          Rôle *
          {/* Un administrateur ne peut pas changer son propre rôle (il perdrait l'accès à cette page). */}
          <select name="role" value={form.role} onChange={changer} disabled={estMonCompte}>
            <option value="">— Choisir —</option>
            {Object.keys(ROLES).map((role) => (
              <option key={role} value={role}>
                {ROLES[role]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {compte ? 'Nouveau mot de passe' : 'Mot de passe *'}
          <input
            name="motPasse"
            type="password"
            value={form.motPasse}
            onChange={changer}
            maxLength={100}
            autoComplete="new-password"
            placeholder={compte ? 'Laisser vide pour ne pas le changer' : ''}
          />
        </label>
      </div>

      {erreur && <p className="alerte alerte-erreur">{erreur}</p>}

      <div className="actions-formulaire">
        <button className="btn btn-secondaire" type="button" onClick={onAnnuler}>
          Annuler
        </button>
        <button className="btn btn-principal" type="submit" disabled={envoiEnCours}>
          {envoiEnCours ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}

export default UtilisateurForm

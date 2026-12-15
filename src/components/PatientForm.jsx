import { useState } from 'react'
import { aujourdhui, dateCourte } from '../dates.js'

// Formulaire d'ajout (patient = null) ou de modification d'un patient.
function PatientForm({ patient, onEnregistrer, onAnnuler }) {
  const [form, setForm] = useState({
    Nom: patient?.Nom ?? '',
    Prenom: patient?.Prenom ?? '',
    Sexe: patient?.Sexe ?? '',
    Tel: patient?.Tel ?? '',
    Adresse: patient?.Adresse ?? '',
    Email: patient?.Email ?? '',
    Date_enregistrement: dateCourte(patient?.Date_enregistrement) || aujourdhui(),
  })
  const [erreur, setErreur] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  // Un seul gestionnaire pour tous les champs : le nom du champ = la clé dans form.
  function changer(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.Nom.trim() || !form.Prenom.trim() || !form.Sexe) {
      setErreur('Le nom, le prénom et le sexe sont obligatoires.')
      return
    }
    if (form.Email.trim() && !/^\S+@\S+\.\S+$/.test(form.Email.trim())) {
      setErreur('L’adresse email n’est pas valide.')
      return
    }

    setEnvoiEnCours(true)
    try {
      await onEnregistrer({
        Nom: form.Nom.trim(),
        Prenom: form.Prenom.trim(),
        Sexe: form.Sexe,
        Tel: form.Tel.trim() || null,
        Adresse: form.Adresse.trim() || null,
        Email: form.Email.trim() || null,
        Date_enregistrement: form.Date_enregistrement,
      })
    } catch (err) {
      setErreur(err.message)
      setEnvoiEnCours(false)
    }
  }

  return (
    <form className="formulaire" onSubmit={handleSubmit} noValidate>
      <div className="grille">
        <label>
          Nom *
          <input name="Nom" value={form.Nom} onChange={changer} maxLength={50} autoFocus />
        </label>
        <label>
          Prénom *
          <input name="Prenom" value={form.Prenom} onChange={changer} maxLength={50} />
        </label>
        <label>
          Sexe *
          <select name="Sexe" value={form.Sexe} onChange={changer}>
            <option value="">— Choisir —</option>
            <option value="Masculin">Masculin</option>
            <option value="Feminin">Féminin</option>
          </select>
        </label>
        <label>
          Téléphone
          <input name="Tel" type="tel" value={form.Tel} onChange={changer} maxLength={20} />
        </label>
        <label>
          Adresse
          <input name="Adresse" value={form.Adresse} onChange={changer} maxLength={100} />
        </label>
        <label>
          Email
          <input name="Email" type="email" value={form.Email} onChange={changer} maxLength={50} />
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

export default PatientForm

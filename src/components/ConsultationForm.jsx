import { useState } from 'react'
import { aujourdhui, dateCourte } from '../dates.js'
import { peut } from '../roles.js'

// Formulaire d'ajout (consultation = null) ou de modification d'une consultation.
// Une consultation datée dans le futur est un rendez-vous.
function ConsultationForm({ consultation, patients, medecins, utilisateur, onEnregistrer, onAnnuler }) {
  const medecinParDefaut = utilisateur.role === 'Medecin' ? utilisateur.nomUtilisateur : ''
  const [form, setForm] = useState({
    Id_Patient: String(consultation?.Id_Patient ?? ''),
    Nom_Prenom_medecin: consultation?.Nom_Prenom_medecin ?? medecinParDefaut,
    Telephone: consultation?.Telephone ?? '',
    Date_Consultation: dateCourte(consultation?.Date_Consultation) || aujourdhui(),
    // Un poids ou une taille à 0 (ou absent) veut dire « non renseigné », comme dans le tableau.
    Poids: consultation?.Poids ? String(consultation.Poids) : '',
    Taille_cm: consultation?.Taille_cm ? String(consultation.Taille_cm) : '',
    Diagnostique: consultation?.Diagnostique ?? '',
  })
  const [erreur, setErreur] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)
  // Seuls l'administrateur et les médecins saisissent les informations médicales.
  const actesMedicaux = peut(utilisateur, 'actesMedicaux')

  function changer(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  // Au choix du patient, on reprend son téléphone (modifiable ensuite).
  function choisirPatient(e) {
    const patient = patients.find((p) => p.Id_Patient === Number(e.target.value))
    setForm({ ...form, Id_Patient: e.target.value, Telephone: patient?.Tel || '' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.Id_Patient || !form.Nom_Prenom_medecin.trim() || !form.Telephone.trim() || !form.Date_Consultation) {
      setErreur('Le patient, le médecin, le téléphone et la date sont obligatoires.')
      return
    }
    // Une année tapée sur 2 chiffres (0027) ou sur 5 chiffres n'est pas une vraie date.
    const annee = Number(form.Date_Consultation.slice(0, 4))
    if (form.Date_Consultation.length !== 10 || annee < 1900) {
      setErreur('La date n’est pas valide (année sur 4 chiffres).')
      return
    }
    // Le téléphone repris de la fiche patient peut être plus long que celui d'une consultation.
    if (form.Telephone.trim().length > 15) {
      setErreur('Le téléphone ne doit pas dépasser 15 caractères.')
      return
    }
    if ((form.Poids && Number(form.Poids) <= 0) || (form.Taille_cm && Number(form.Taille_cm) <= 0)) {
      setErreur('Le poids et la taille doivent être des nombres positifs.')
      return
    }

    setEnvoiEnCours(true)
    try {
      // Poids et taille sont envoyés tels quels : l'API les convertit en nombres
      // et enregistre un champ vide ('') comme « non renseigné ».
      await onEnregistrer({
        Id_Patient: Number(form.Id_Patient),
        Nom_Prenom_medecin: form.Nom_Prenom_medecin.trim(),
        Telephone: form.Telephone.trim(),
        Date_Consultation: form.Date_Consultation,
        Poids: form.Poids,
        Taille_cm: form.Taille_cm,
        Diagnostique: form.Diagnostique.trim() || null,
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
          Patient *
          <select name="Id_Patient" value={form.Id_Patient} onChange={choisirPatient}>
            <option value="">— Choisir un patient —</option>
            {patients.map((p) => (
              <option key={p.Id_Patient} value={p.Id_Patient}>
                #{p.Id_Patient} — {p.Prenom} {p.Nom}
              </option>
            ))}
          </select>
        </label>
        <label>
          Médecin *
          <input
            name="Nom_Prenom_medecin"
            list="liste-medecins"
            value={form.Nom_Prenom_medecin}
            onChange={changer}
            maxLength={100}
          />
          <datalist id="liste-medecins">
            {medecins.map((m) => (
              <option key={m.Id_Utilisateur} value={m.nomUtilisateur} />
            ))}
          </datalist>
        </label>
        <label>
          Téléphone de contact *
          <input name="Telephone" type="tel" value={form.Telephone} onChange={changer} maxLength={15} />
        </label>
        <label>
          Date *
          <input name="Date_Consultation" type="date" value={form.Date_Consultation} onChange={changer} />
        </label>

        {actesMedicaux && (
          <>
            <label>
              Poids (kg)
              <input name="Poids" type="number" min="0" step="0.1" value={form.Poids} onChange={changer} />
            </label>
            <label>
              Taille (cm)
              <input name="Taille_cm" type="number" min="0" value={form.Taille_cm} onChange={changer} />
            </label>
          </>
        )}
      </div>

      {actesMedicaux && (
        <label>
          Diagnostic
          <textarea name="Diagnostique" rows="3" value={form.Diagnostique} onChange={changer} />
        </label>
      )}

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

export default ConsultationForm

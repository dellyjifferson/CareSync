import { useState } from 'react'
import { estAVenir, formatDate } from '../dates.js'

// Formulaire d'ajout (prescription = null) ou de modification du texte d'une prescription.
function PrescriptionForm({ prescription, consultations, onEnregistrer, onAnnuler }) {
  const [noConsultation, setNoConsultation] = useState(String(prescription?.no_consultation ?? ''))
  const [texte, setTexte] = useState(prescription?.prescription ?? '')
  const [erreur, setErreur] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  // À la création, on ne prescrit pas pour un rendez-vous qui n'a pas encore eu lieu.
  // En modification, la consultation ne change pas : on garde toute la liste pour l'afficher.
  const consultationsPossibles = prescription ? consultations : consultations.filter((c) => !estAVenir(c))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!noConsultation || !texte.trim()) {
      setErreur('Choisissez une consultation et saisissez la prescription.')
      return
    }

    setEnvoiEnCours(true)
    try {
      await onEnregistrer(Number(noConsultation), texte.trim())
    } catch (err) {
      setErreur(err.message)
      setEnvoiEnCours(false)
    }
  }

  return (
    <form className="formulaire" onSubmit={handleSubmit} noValidate>
      <label>
        Consultation *
        <select
          value={noConsultation}
          onChange={(e) => setNoConsultation(e.target.value)}
          disabled={prescription !== null}
        >
          <option value="">— Choisir une consultation —</option>
          {consultationsPossibles.map((c) => (
            <option key={c.no_Consultation} value={c.no_Consultation}>
              #{c.no_Consultation} — {formatDate(c.Date_Consultation)} — {c.Prenom} {c.Nom} ({c.Nom_Prenom_medecin})
            </option>
          ))}
        </select>
      </label>

      <label>
        Prescription *
        <textarea
          rows="4"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          maxLength={250}
          placeholder="Ex. : Paracétamol 500 mg, 1 comprimé matin et soir pendant 5 jours"
          autoFocus
        />
      </label>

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

export default PrescriptionForm

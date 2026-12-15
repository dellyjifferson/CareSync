import { useEffect, useState } from 'react'
import { getConsultationsDuPatient } from '../api.js'
import { estAVenir, formatDate } from '../dates.js'

// Fiche détaillée d'un patient avec l'historique de ses consultations.
function PatientFiche({ patient }) {
  const [consultations, setConsultations] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    getConsultationsDuPatient(patient.Id_Patient)
      .then(setConsultations)
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [patient.Id_Patient])

  return (
    <div>
      <dl className="fiche">
        <dt>Dossier</dt>
        <dd>#{patient.Id_Patient}</dd>
        <dt>Nom complet</dt>
        <dd>{patient.Prenom} {patient.Nom}</dd>
        <dt>Sexe</dt>
        <dd>{patient.Sexe === 'Feminin' ? 'Féminin' : patient.Sexe}</dd>
        <dt>Téléphone</dt>
        <dd>{patient.Tel || '—'}</dd>
        <dt>Adresse</dt>
        <dd>{patient.Adresse || '—'}</dd>
        <dt>Email</dt>
        <dd>{patient.Email || '—'}</dd>
        <dt>Enregistré le</dt>
        <dd>{formatDate(patient.Date_enregistrement)}</dd>
      </dl>

      <h3>Consultations {!chargement && `(${consultations.length})`}</h3>
      {chargement && <p className="vide">Chargement…</p>}
      {erreur && <p className="alerte alerte-erreur">{erreur}</p>}
      {!chargement && !erreur && consultations.length === 0 && <p className="vide">Aucune consultation.</p>}
      {consultations.length > 0 && (
        <ul className="liste">
          {consultations.map((c) => (
            <li key={c.no_Consultation}>
              <strong>{formatDate(c.Date_Consultation)}</strong>
              {estAVenir(c) && <span className="badge badge-info">Rendez-vous</span>} —{' '}
              {c.Nom_Prenom_medecin} · {c.Diagnostique || 'Sans diagnostic'}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PatientFiche

import { useEffect, useState } from 'react'
import { getConsultations, getPatients, getPrescriptions } from '../api.js'
import { dateCourte, estAVenir, formatDate } from '../dates.js'
import { ROLES } from '../roles.js'

// Tableau de bord : quelques chiffres, les prochains rendez-vous et les dernières consultations.
function Accueil({ utilisateur }) {
  const [patients, setPatients] = useState([])
  const [consultations, setConsultations] = useState([])
  const [prescriptions, setPrescriptions] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    Promise.all([getPatients(), getConsultations(), getPrescriptions()])
      .then(([listePatients, listeConsultations, listePrescriptions]) => {
        setPatients(listePatients)
        setConsultations(listeConsultations)
        setPrescriptions(listePrescriptions)
      })
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  // filter() crée un nouveau tableau : on peut le trier sans modifier l'état.
  const prochainsRendezVous = consultations
    .filter(estAVenir)
    .sort((a, b) => dateCourte(a.Date_Consultation).localeCompare(dateCourte(b.Date_Consultation)))
  const dernieresConsultations = consultations
    .filter((c) => !estAVenir(c))
    .sort((a, b) => dateCourte(b.Date_Consultation).localeCompare(dateCourte(a.Date_Consultation)))
    .slice(0, 5)

  const statistiques = [
    { titre: 'Patients', valeur: patients.length },
    { titre: 'Consultations', valeur: consultations.length },
    { titre: 'Rendez-vous à venir', valeur: prochainsRendezVous.length },
    { titre: 'Prescriptions', valeur: prescriptions.length },
  ]

  const dateDuJour = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <section>
      <header className="entete-page">
        <div>
          <h1>Bonjour, {utilisateur.nomUtilisateur}</h1>
          <p className="texte-discret">
            {dateDuJour} · {ROLES[utilisateur.role]}
          </p>
        </div>
      </header>

      {erreur && <p className="alerte alerte-erreur">{erreur}</p>}

      <div className="stats">
        {statistiques.map((stat) => (
          <div className="carte stat" key={stat.titre}>
            <strong>{chargement ? '…' : stat.valeur}</strong>
            <span>{stat.titre}</span>
          </div>
        ))}
      </div>

      <div className="colonnes">
        <div className="carte">
          <h2>Prochains rendez-vous</h2>
          {!chargement && !erreur && prochainsRendezVous.length === 0 && <p className="vide">Aucun rendez-vous à venir.</p>}
          <ul className="liste">
            {prochainsRendezVous.map((c) => (
              <li key={c.no_Consultation}>
                <strong>{formatDate(c.Date_Consultation)}</strong> — {c.Prenom} {c.Nom}
                <span className="texte-discret"> avec {c.Nom_Prenom_medecin}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="carte">
          <h2>Dernières consultations</h2>
          {!chargement && !erreur && dernieresConsultations.length === 0 && <p className="vide">Aucune consultation.</p>}
          <ul className="liste">
            {dernieresConsultations.map((c) => (
              <li key={c.no_Consultation}>
                <strong>{formatDate(c.Date_Consultation)}</strong> — {c.Prenom} {c.Nom}
                <span className="texte-discret"> : {c.Diagnostique || 'diagnostic non renseigné'}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default Accueil

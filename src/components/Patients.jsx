import { useEffect, useState } from 'react'
import { ajouterPatient, getPatients, modifierPatient, supprimerPatient } from '../api.js'
import { formatDate } from '../dates.js'
import { peut } from '../roles.js'
import Modal from './Modal.jsx'
import PatientFiche from './PatientFiche.jsx'
import PatientForm from './PatientForm.jsx'

function Patients({ utilisateur }) {
  const [patients, setPatients] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const [recherche, setRecherche] = useState('')
  const [filtreSexe, setFiltreSexe] = useState('')
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [patientModifie, setPatientModifie] = useState(null) // null = nouveau patient
  const [patientAffiche, setPatientAffiche] = useState(null)

  // Chargement de la liste au premier affichage de la page.
  useEffect(() => {
    getPatients()
      .then(setPatients)
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  function ouvrirFormulaire(patient) {
    setPatientModifie(patient)
    setFormulaireOuvert(true)
    setMessage('')
  }

  // Appelée par PatientForm. Si l'API renvoie une erreur, le formulaire l'affiche.
  async function enregistrer(donnees) {
    if (patientModifie) {
      const patientMisAJour = await modifierPatient(patientModifie.Id_Patient, donnees)
      setPatients(patients.map((p) => (p.Id_Patient === patientMisAJour.Id_Patient ? patientMisAJour : p)))
      setMessage('Patient modifié avec succès.')
    } else {
      const nouveauPatient = await ajouterPatient(donnees)
      setPatients([nouveauPatient, ...patients])
      setMessage('Patient ajouté avec succès.')
    }
    setErreur('')
    setFormulaireOuvert(false)
  }

  async function supprimer(patient) {
    if (!window.confirm(`Supprimer le dossier de ${patient.Prenom} ${patient.Nom} ?`)) return
    try {
      await supprimerPatient(patient.Id_Patient)
      setPatients(patients.filter((p) => p.Id_Patient !== patient.Id_Patient))
      setMessage('Patient supprimé.')
      setErreur('')
    } catch (err) {
      setMessage('')
      setErreur(`${err.message} Si ce patient a des consultations, supprimez-les d’abord.`)
    }
  }

  // Recherche (nom, prénom, téléphone, email) et filtre par sexe.
  const texte = recherche.trim().toLowerCase()
  const patientsAffiches = patients.filter((p) => {
    const infos = `${p.Nom} ${p.Prenom} ${p.Tel ?? ''} ${p.Email ?? ''}`.toLowerCase()
    return infos.includes(texte) && (filtreSexe === '' || p.Sexe === filtreSexe)
  })

  return (
    <section>
      <header className="entete-page">
        <div>
          <h1>Patients</h1>
          <p className="texte-discret">{patients.length} dossier(s) enregistré(s)</p>
        </div>
        <button className="btn btn-principal" type="button" onClick={() => ouvrirFormulaire(null)}>
          + Nouveau patient
        </button>
      </header>

      {message && <p className="alerte alerte-succes">{message}</p>}
      {erreur && <p className="alerte alerte-erreur">{erreur}</p>}

      <div className="filtres">
        <input
          type="search"
          placeholder="Rechercher un nom, un téléphone, un email…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
        <select value={filtreSexe} onChange={(e) => setFiltreSexe(e.target.value)}>
          <option value="">Tous les sexes</option>
          <option value="Masculin">Masculin</option>
          <option value="Feminin">Féminin</option>
        </select>
      </div>

      <div className="carte">
        {chargement && <p className="vide">Chargement…</p>}
        {!chargement && !erreur && patientsAffiches.length === 0 && <p className="vide">Aucun patient trouvé.</p>}
        {patientsAffiches.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>N°</th>
                <th>Patient</th>
                <th>Sexe</th>
                <th>Téléphone</th>
                <th>Email</th>
                <th>Enregistré le</th>
                <th className="actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {patientsAffiches.map((patient) => (
                <tr key={patient.Id_Patient}>
                  <td>#{patient.Id_Patient}</td>
                  <td>
                    <strong>
                      {patient.Prenom} {patient.Nom}
                    </strong>
                  </td>
                  <td>{patient.Sexe === 'Feminin' ? 'Féminin' : patient.Sexe}</td>
                  <td>{patient.Tel || '—'}</td>
                  <td>{patient.Email || '—'}</td>
                  <td>{formatDate(patient.Date_enregistrement)}</td>
                  <td className="actions">
                    <button className="btn-lien" type="button" onClick={() => setPatientAffiche(patient)}>
                      Voir
                    </button>
                    <button className="btn-lien" type="button" onClick={() => ouvrirFormulaire(patient)}>
                      Modifier
                    </button>
                    {peut(utilisateur, 'supprimer') && (
                      <button className="btn-lien danger" type="button" onClick={() => supprimer(patient)}>
                        Supprimer
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {formulaireOuvert && (
        <Modal
          titre={patientModifie ? 'Modifier le patient' : 'Nouveau patient'}
          onFermer={() => setFormulaireOuvert(false)}
        >
          <PatientForm
            patient={patientModifie}
            onEnregistrer={enregistrer}
            onAnnuler={() => setFormulaireOuvert(false)}
          />
        </Modal>
      )}

      {patientAffiche && (
        <Modal titre="Fiche patient" onFermer={() => setPatientAffiche(null)}>
          <PatientFiche patient={patientAffiche} />
        </Modal>
      )}
    </section>
  )
}

export default Patients

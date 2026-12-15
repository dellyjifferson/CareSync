import { useEffect, useState } from 'react'
import {
  ajouterConsultation,
  getConsultations,
  getMedecins,
  getPatients,
  modifierConsultation,
  supprimerConsultation,
} from '../api.js'
import { dateCourte, estAVenir, formatDate } from '../dates.js'
import { peut } from '../roles.js'
import ConsultationForm from './ConsultationForm.jsx'
import Modal from './Modal.jsx'

function Consultations({ utilisateur }) {
  const [consultations, setConsultations] = useState([])
  const [patients, setPatients] = useState([])
  const [medecins, setMedecins] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const [recherche, setRecherche] = useState('')
  const [periode, setPeriode] = useState('toutes')
  const [filtreDate, setFiltreDate] = useState('')
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [consultationModifiee, setConsultationModifiee] = useState(null) // null = nouvelle

  // Les patients et les médecins servent aux listes du formulaire.
  useEffect(() => {
    Promise.all([getConsultations(), getPatients(), getMedecins()])
      .then(([listeConsultations, listePatients, listeMedecins]) => {
        setConsultations(listeConsultations)
        setPatients(listePatients)
        setMedecins(listeMedecins)
      })
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  function ouvrirFormulaire(consultation) {
    setConsultationModifiee(consultation)
    setFormulaireOuvert(true)
    setMessage('')
  }

  async function enregistrer(donnees) {
    // L'API ne renvoie pas le nom du patient après un ajout/une modification : on l'ajoute.
    const patient = patients.find((p) => p.Id_Patient === donnees.Id_Patient)
    if (consultationModifiee) {
      const reponse = await modifierConsultation(consultationModifiee.no_Consultation, donnees)
      const miseAJour = { ...reponse, Nom: patient?.Nom, Prenom: patient?.Prenom }
      setConsultations(consultations.map((c) => (c.no_Consultation === miseAJour.no_Consultation ? miseAJour : c)))
      setMessage('Consultation modifiée avec succès.')
    } else {
      const reponse = await ajouterConsultation(donnees)
      const nouvelle = { ...reponse, Nom: patient?.Nom, Prenom: patient?.Prenom }
      setConsultations([nouvelle, ...consultations])
      setMessage(estAVenir(nouvelle) ? 'Rendez-vous planifié avec succès.' : 'Consultation enregistrée avec succès.')
    }
    setErreur('')
    setFormulaireOuvert(false)
  }

  async function supprimer(consultation) {
    if (!window.confirm(`Supprimer la consultation n°${consultation.no_Consultation} ?`)) return
    try {
      await supprimerConsultation(consultation.no_Consultation)
      setConsultations(consultations.filter((c) => c.no_Consultation !== consultation.no_Consultation))
      setMessage('Consultation supprimée.')
      setErreur('')
    } catch (err) {
      setMessage('')
      setErreur(`${err.message} Si cette consultation a des prescriptions, supprimez-les d’abord.`)
    }
  }

  // Filtres : texte (patient, médecin, diagnostic), période et date exacte.
  const texte = recherche.trim().toLowerCase()
  const consultationsAffichees = consultations.filter((c) => {
    const infos = `${c.Prenom} ${c.Nom} ${c.Nom_Prenom_medecin} ${c.Diagnostique ?? ''}`.toLowerCase()
    let bonnePeriode = true
    if (periode === 'avenir') bonnePeriode = estAVenir(c)
    if (periode === 'passees') bonnePeriode = !estAVenir(c)
    const bonneDate = filtreDate === '' || dateCourte(c.Date_Consultation) === filtreDate
    return infos.includes(texte) && bonnePeriode && bonneDate
  })
  const nombreRendezVous = consultations.filter(estAVenir).length
  // Seuls l'administrateur et les médecins modifient ; seul l'administrateur supprime.
  const peutModifier = peut(utilisateur, 'actesMedicaux')
  const peutSupprimer = peut(utilisateur, 'supprimer')

  return (
    <section>
      <header className="entete-page">
        <div>
          <h1>Consultations & rendez-vous</h1>
          <p className="texte-discret">
            {consultations.length} consultation(s) dont {nombreRendezVous} rendez-vous à venir
          </p>
        </div>
        <button className="btn btn-principal" type="button" onClick={() => ouvrirFormulaire(null)}>
          + Nouvelle consultation / RDV
        </button>
      </header>

      {message && <p className="alerte alerte-succes">{message}</p>}
      {erreur && <p className="alerte alerte-erreur">{erreur}</p>}

      <div className="filtres">
        <input
          type="search"
          placeholder="Rechercher un patient, un médecin, un diagnostic…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
        <select value={periode} onChange={(e) => setPeriode(e.target.value)}>
          <option value="toutes">Toutes les dates</option>
          <option value="avenir">Rendez-vous à venir</option>
          <option value="passees">Consultations passées</option>
        </select>
        <input type="date" value={filtreDate} onChange={(e) => setFiltreDate(e.target.value)} />
      </div>

      <div className="carte">
        {chargement && <p className="vide">Chargement…</p>}
        {!chargement && !erreur && consultationsAffichees.length === 0 && <p className="vide">Aucune consultation trouvée.</p>}
        {consultationsAffichees.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>N°</th>
                <th>Date</th>
                <th>Patient</th>
                <th>Médecin</th>
                <th>Poids / Taille</th>
                <th>Diagnostic</th>
                {(peutModifier || peutSupprimer) && <th className="actions">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {consultationsAffichees.map((c) => (
                <tr key={c.no_Consultation}>
                  <td>#{c.no_Consultation}</td>
                  <td>
                    {formatDate(c.Date_Consultation)}
                    {estAVenir(c) && <span className="badge badge-info">Rendez-vous</span>}
                  </td>
                  <td>
                    <strong>{c.Prenom ? `${c.Prenom} ${c.Nom}` : `Patient #${c.Id_Patient}`}</strong>
                  </td>
                  <td>{c.Nom_Prenom_medecin}</td>
                  <td>
                    {c.Poids ? `${c.Poids} kg` : '—'} / {c.Taille_cm ? `${c.Taille_cm} cm` : '—'}
                  </td>
                  <td>{c.Diagnostique || '—'}</td>
                  {(peutModifier || peutSupprimer) && (
                    <td className="actions">
                      {peutModifier && (
                        <button className="btn-lien" type="button" onClick={() => ouvrirFormulaire(c)}>
                          Modifier
                        </button>
                      )}
                      {peutSupprimer && (
                        <button className="btn-lien danger" type="button" onClick={() => supprimer(c)}>
                          Supprimer
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {formulaireOuvert && (
        <Modal
          titre={consultationModifiee ? 'Modifier la consultation' : 'Nouvelle consultation / rendez-vous'}
          onFermer={() => setFormulaireOuvert(false)}
        >
          <ConsultationForm
            consultation={consultationModifiee}
            patients={patients}
            medecins={medecins}
            utilisateur={utilisateur}
            onEnregistrer={enregistrer}
            onAnnuler={() => setFormulaireOuvert(false)}
          />
        </Modal>
      )}
    </section>
  )
}

export default Consultations

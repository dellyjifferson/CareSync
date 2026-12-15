import { useEffect, useState } from 'react'
import logoCareSync from '../assets/caresync.png'
import {
  ajouterPrescription,
  getConsultations,
  getPrescriptions,
  modifierPrescription,
  supprimerPrescription,
} from '../api.js'
import { formatDate } from '../dates.js'
import { peut } from '../roles.js'
import ActionButton from './ActionButton.jsx'
import Modal from './Modal.jsx'
import PrescriptionForm from './PrescriptionForm.jsx'

function Prescriptions({ utilisateur }) {
  const [prescriptions, setPrescriptions] = useState([])
  const [consultations, setConsultations] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const [recherche, setRecherche] = useState('')
  const [filtreConsultation, setFiltreConsultation] = useState('')
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [prescriptionModifiee, setPrescriptionModifiee] = useState(null) // null = nouvelle
  const [prescriptionAImprimer, setPrescriptionAImprimer] = useState(null)

  // L'API renvoie chaque prescription avec le patient, le médecin et la date de sa consultation.
  // La liste des consultations sert au filtre et au formulaire.
  useEffect(() => {
    Promise.all([getPrescriptions(), getConsultations()])
      .then(([listePrescriptions, listeConsultations]) => {
        setPrescriptions(listePrescriptions)
        setConsultations(listeConsultations)
      })
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  useEffect(() => {
    if (!prescriptionAImprimer) return

    function terminerImpression() {
      setPrescriptionAImprimer(null)
    }

    window.addEventListener('afterprint', terminerImpression, { once: true })
    window.print()

    return () => window.removeEventListener('afterprint', terminerImpression)
  }, [prescriptionAImprimer])

  function ouvrirFormulaire(prescription) {
    setPrescriptionModifiee(prescription)
    setFormulaireOuvert(true)
    setMessage('')
  }

  async function enregistrer(noConsultation, texte) {
    // Une prescription est identifiée par sa consultation et son texte : pas de doublon.
    // On compare comme la base : sans tenir compte des majuscules ni des accents.
    const doublon = prescriptions.some(
      (p) =>
        p !== prescriptionModifiee &&
        p.no_consultation === noConsultation &&
        p.prescription.localeCompare(texte, 'fr', { sensitivity: 'base' }) === 0,
    )
    if (doublon) {
      throw new Error('Cette prescription existe déjà pour cette consultation.')
    }

    if (prescriptionModifiee) {
      await modifierPrescription(noConsultation, prescriptionModifiee.prescription, texte)
      setPrescriptions(
        prescriptions.map((p) => (p === prescriptionModifiee ? { ...p, prescription: texte } : p)),
      )
      setMessage('Prescription modifiée avec succès.')
    } else {
      await ajouterPrescription(noConsultation, texte)
      // On reprend les informations de la consultation (patient, médecin, date) pour l'affichage.
      const consultation = consultations.find((c) => c.no_Consultation === noConsultation)
      setPrescriptions([{ ...consultation, no_consultation: noConsultation, prescription: texte }, ...prescriptions])
      setMessage('Prescription ajoutée avec succès.')
    }
    setErreur('')
    setFormulaireOuvert(false)
  }

  async function supprimer(prescription) {
    if (!window.confirm(`Supprimer la prescription « ${prescription.prescription} » ?`)) return
    try {
      await supprimerPrescription(prescription.no_consultation, prescription.prescription)
      setPrescriptions(prescriptions.filter((p) => p !== prescription))
      setMessage('Prescription supprimée.')
      setErreur('')
    } catch (err) {
      setMessage('')
      setErreur(err.message)
    }
  }

  // Filtres : texte (prescription, patient, médecin) et consultation.
  const texte = recherche.trim().toLowerCase()
  const prescriptionsAffichees = prescriptions.filter((p) => {
    const infos = `${p.prescription} ${p.Prenom} ${p.Nom} ${p.Nom_Prenom_medecin}`.toLowerCase()
    const bonneConsultation = filtreConsultation === '' || p.no_consultation === Number(filtreConsultation)
    return infos.includes(texte) && bonneConsultation
  })

  // La consultation liée fournit les informations du document imprimé.
  const consultationAImprimer = prescriptionAImprimer
    ? consultations.find((c) => c.no_Consultation === prescriptionAImprimer.no_consultation)
    : null
  const peutModifier = peut(utilisateur, 'actesMedicaux')
  const peutSupprimer = peut(utilisateur, 'supprimer')

  return (
    <section>
      <header className="entete-page">
        <div>
          <h1>Prescriptions</h1>
          <p className="texte-discret">{prescriptions.length} prescription(s) enregistrée(s)</p>
        </div>
        <div className="actions-formulaire">
          {peutModifier && (
            <button className="btn btn-principal" type="button" onClick={() => ouvrirFormulaire(null)}>
              + Nouvelle prescription
            </button>
          )}
        </div>
      </header>

      {message && <p className="alerte alerte-succes">{message}</p>}
      {erreur && <p className="alerte alerte-erreur">{erreur}</p>}

      <div className="filtres">
        <input
          type="search"
          placeholder="Rechercher une prescription, un patient, un médecin…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
        <select value={filtreConsultation} onChange={(e) => setFiltreConsultation(e.target.value)}>
          <option value="">Toutes les consultations</option>
          {consultations.map((c) => (
            <option key={c.no_Consultation} value={c.no_Consultation}>
              #{c.no_Consultation} — {formatDate(c.Date_Consultation)} — {c.Prenom} {c.Nom}
            </option>
          ))}
        </select>
      </div>

      <div className="carte">
        {chargement && <p className="vide">Chargement…</p>}
        {!chargement && !erreur && prescriptionsAffichees.length === 0 && <p className="vide">Aucune prescription trouvée.</p>}
        {prescriptionsAffichees.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Prescription</th>
                <th>Consultation</th>
                <th>Patient</th>
                <th>Médecin</th>
                <th className="actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {prescriptionsAffichees.map((p) => (
                // Pas d'identifiant dans l'API : la consultation + le texte sont uniques (voir enregistrer).
                <tr key={`${p.no_consultation}-${p.prescription}`}>
                  <td>
                    <strong>{p.prescription}</strong>
                  </td>
                  <td>
                    #{p.no_consultation} — {formatDate(p.Date_Consultation)}
                  </td>
                  <td>
                    {p.Prenom} {p.Nom}
                  </td>
                  <td>{p.Nom_Prenom_medecin}</td>
                  <td className="actions">
                    <div className="actions-ligne">
                      {peutModifier && (
                        <ActionButton action="modifier" onClick={() => ouvrirFormulaire(p)} />
                      )}
                      {peutSupprimer && (
                        <ActionButton action="supprimer" onClick={() => supprimer(p)} />
                      )}
                      <ActionButton action="imprimer" onClick={() => setPrescriptionAImprimer(p)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {formulaireOuvert && (
        <Modal
          titre={prescriptionModifiee ? 'Modifier la prescription' : 'Nouvelle prescription'}
          onFermer={() => setFormulaireOuvert(false)}
        >
          <PrescriptionForm
            prescription={prescriptionModifiee}
            consultations={consultations}
            onEnregistrer={enregistrer}
            onAnnuler={() => setFormulaireOuvert(false)}
          />
        </Modal>
      )}

      {prescriptionAImprimer && consultationAImprimer && (
        <article className="ordonnance-imprimable">
          <header className="ordonnance-entete">
            <div className="ordonnance-identite">
              <img src={logoCareSync} alt="CareSync" />
              <div>
                <strong>CareSync · Gestion médicale</strong>
                <span>Ordonnance médicale officielle</span>
              </div>
            </div>
            <div className="ordonnance-reference">
              <strong>PRES-{String(prescriptionAImprimer.no_consultation).padStart(4, '0')}</strong>
              <span>Date : {formatDate(consultationAImprimer.Date_Consultation)}</span>
            </div>
          </header>

          <div className="ordonnance-infos">
            <section>
              <h2>Patient</h2>
              <strong>{consultationAImprimer.Prenom} {consultationAImprimer.Nom}</strong>
              <span>Identifiant : PAT-{String(consultationAImprimer.Id_Patient).padStart(4, '0')}</span>
            </section>
            <section>
              <h2>Médecin prescripteur & consultation</h2>
              <strong>{consultationAImprimer.Nom_Prenom_medecin}</strong>
              <span>Consultation du {formatDate(consultationAImprimer.Date_Consultation)}</span>
            </section>
          </div>

          <section className="ordonnance-prescription">
            <span className="ordonnance-badge">Rx · Prescription</span>
            <p>{prescriptionAImprimer.prescription}</p>
          </section>

          <footer className="ordonnance-signature">
            <span>Signature et cachet du médecin</span>
            <strong>{consultationAImprimer.Nom_Prenom_medecin}</strong>
            <small>Document généré depuis CareSync · Référence PRES-{String(prescriptionAImprimer.no_consultation).padStart(4, '0')}</small>
          </footer>
        </article>
      )}
    </section>
  )
}

export default Prescriptions

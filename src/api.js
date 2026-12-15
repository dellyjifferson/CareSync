// Toutes les communications avec l'API REST "Gestion Hôpital" passent par ce fichier.
const API_URL = 'http://localhost:3000/api'

// Envoie une requête à l'API et renvoie la réponse JSON.
// En cas d'erreur, lance une Error avec un message lisible : celui du serveur,
// sauf si le serveur est injoignable ou en cas d'erreur 500.
async function requete(chemin, methode = 'GET', donnees) {
  let reponse
  try {
    reponse = await fetch(API_URL + chemin, {
      method: methode,
      headers: { 'Content-Type': 'application/json' },
      body: donnees ? JSON.stringify(donnees) : undefined,
    })
  } catch {
    throw new Error('Impossible de contacter le serveur. Vérifiez que l’API est démarrée.')
  }

  const resultat = await reponse.json().catch(() => ({}))
  if (reponse.status === 500) {
    // Le message d'une erreur 500 contient le détail SQL : on ne l'affiche pas.
    throw new Error('Erreur du serveur ou de la base de données.')
  }
  if (!reponse.ok) {
    throw new Error(resultat.error || `Erreur du serveur (code ${reponse.status}).`)
  }
  return resultat
}

// Utilisateurs et connexion
export const connecter = (nomUtilisateur, motPasse) =>
  requete('/utilisateurs/login', 'POST', { nomUtilisateur, motPasse })
export const getUtilisateurs = () => requete('/utilisateurs')
export const getMedecins = () => requete('/utilisateurs?role=Medecin')
export const ajouterUtilisateur = (utilisateur) => requete('/utilisateurs', 'POST', utilisateur)
export const modifierUtilisateur = (id, utilisateur) => requete(`/utilisateurs/${id}`, 'PUT', utilisateur)
export const supprimerUtilisateur = (id) => requete(`/utilisateurs/${id}`, 'DELETE')

// Patients
export const getPatients = () => requete('/patients')
export const ajouterPatient = (patient) => requete('/patients', 'POST', patient)
export const modifierPatient = (id, patient) => requete(`/patients/${id}`, 'PUT', patient)
export const supprimerPatient = (id) => requete(`/patients/${id}`, 'DELETE')

// Consultations (un rendez-vous est une consultation planifiée à une date future)
export const getConsultations = () => requete('/consultations')
export const getConsultationsDuPatient = (idPatient) => requete(`/consultations?Id_Patient=${idPatient}`)
export const ajouterConsultation = (consultation) => requete('/consultations', 'POST', consultation)
export const modifierConsultation = (no, consultation) => requete(`/consultations/${no}`, 'PUT', consultation)
export const supprimerConsultation = (no) => requete(`/consultations/${no}`, 'DELETE')

// Prescriptions (identifiées par leur consultation et leur texte : l'API n'a pas d'identifiant)
export const getPrescriptions = () => requete('/prescriptions')
export const ajouterPrescription = (no_consultation, prescription) =>
  requete('/prescriptions', 'POST', { no_consultation, prescription })
export const modifierPrescription = (no_consultation, ancienne_prescription, prescription) =>
  requete('/prescriptions', 'PUT', { no_consultation, ancienne_prescription, prescription })
export const supprimerPrescription = (no_consultation, prescription) =>
  requete('/prescriptions', 'DELETE', { no_consultation, prescription })

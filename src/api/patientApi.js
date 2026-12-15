const PATIENTS_API_URL = 'http://localhost:3000/api/patients'
const PATIENT_FIELDS = [
  'Nom',
  'Prenom',
  'Sexe',
  'Tel',
  'Adresse',
  'Email',
  'Date_enregistrement',
]

class PatientApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'PatientApiError'
    this.status = status
  }
}

function isPatientRecord(patient) {
  return (
    patient &&
    typeof patient === 'object' &&
    Number.isInteger(patient.Id_Patient) &&
    PATIENT_FIELDS.every(
      (field) => patient[field] === null || typeof patient[field] === 'string',
    )
  )
}

async function requestJson(url, signal, options = {}) {
  const response = await fetch(url, { ...options, signal })
  let body

  try {
    body = await response.json()
  } catch {
    if (response.ok) {
      throw new Error('La réponse du serveur n’est pas un JSON valide.')
    }
  }

  if (!response.ok) {
    const detail = typeof body?.error === 'string' ? body.error : ''
    throw new PatientApiError(
      detail ? `${detail} (HTTP ${response.status})` : `Erreur HTTP ${response.status}.`,
      response.status,
    )
  }

  return { body, status: response.status }
}

export async function getPatients(sexe, signal) {
  const url = new URL(PATIENTS_API_URL)
  if (sexe) url.searchParams.set('Sexe', sexe)

  const { body } = await requestJson(url, signal)
  if (!Array.isArray(body) || !body.every(isPatientRecord)) {
    throw new Error('Le serveur a retourné une liste de patients au format inattendu.')
  }

  return body
}

export async function deletePatient(id) {
  const { body, status } = await requestJson(
    `${PATIENTS_API_URL}/${encodeURIComponent(id)}`,
    undefined,
    { method: 'DELETE' },
  )

  if (status !== 200) {
    throw new PatientApiError(
      `Le serveur a retourné un statut inattendu (HTTP ${status}).`,
      status,
    )
  }
  if (!body || typeof body.message !== 'string') {
    throw new Error('Le serveur a supprimé le patient, mais sa réponse est au format inattendu.')
  }

  return body.message
}

export async function getPatientById(id, signal) {
  const { body } = await requestJson(
    `${PATIENTS_API_URL}/${encodeURIComponent(id)}`,
    signal,
  )

  if (!isPatientRecord(body) || body.Id_Patient !== Number(id)) {
    throw new Error('Le serveur a retourné une fiche patient au format inattendu.')
  }

  return body
}

export async function createPatient(payload) {
  const { body, status } = await requestJson(PATIENTS_API_URL, undefined, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (status !== 201) {
    throw new Error(`Le serveur a retourné un statut inattendu (HTTP ${status}).`)
  }
  if (!isPatientRecord(body)) {
    throw new Error('Le serveur a enregistré le patient, mais sa réponse est au format inattendu.')
  }

  return body
}

export async function updatePatient(id, payload) {
  const { body, status } = await requestJson(
    `${PATIENTS_API_URL}/${encodeURIComponent(id)}`,
    undefined,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  )

  if (status !== 200) {
    throw new Error(`Le serveur a retourné un statut inattendu (HTTP ${status}).`)
  }
  if (!isPatientRecord(body) || body.Id_Patient !== Number(id)) {
    throw new Error('Le serveur a modifié le patient, mais sa réponse est au format inattendu.')
  }

  return body
}

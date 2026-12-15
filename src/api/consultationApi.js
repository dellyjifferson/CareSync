const CONSULTATIONS_API_URL = 'http://localhost:3000/api/consultations'

class ConsultationApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ConsultationApiError'
    this.status = status
  }
}

function isConsultationRecord(record) {
  return (
    record &&
    typeof record === 'object' &&
    Number.isInteger(record.no_Consultation) &&
    (record.Id_Patient === null || Number.isInteger(record.Id_Patient)) &&
    typeof record.Nom_Prenom_medecin === 'string' &&
    typeof record.Telephone === 'string' &&
    (record.Poids === null || typeof record.Poids === 'number') &&
    (record.Taille_cm === null || typeof record.Taille_cm === 'number') &&
    (record.Diagnostique === null || typeof record.Diagnostique === 'string') &&
    (record.Date_Consultation === null || typeof record.Date_Consultation === 'string')
  )
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options)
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
    throw new ConsultationApiError(
      detail ? `${detail} (HTTP ${response.status})` : `Erreur HTTP ${response.status}.`,
      response.status,
    )
  }

  return { body, status: response.status }
}

function validateSavedRecord(body, id) {
  if (!isConsultationRecord(body) || (id && body.no_Consultation !== Number(id))) {
    throw new Error('Le serveur a répondu avec une consultation au format inattendu.')
  }
  return body
}

export function toApiConsultationPayload(payload) {
  return {
    Id_Patient: Number(payload.patientId),
    Nom_Prenom_medecin: payload.doctor,
    Telephone: payload.telephone,
    Poids: payload.poids === '' ? null : Number(payload.poids),
    Taille_cm: payload.taille === '' ? null : Number(payload.taille),
    Diagnostique: payload.diagnostic || null,
    Date_Consultation: payload.dateIso,
  }
}

export async function getConsultations(signal) {
  const { body } = await requestJson(CONSULTATIONS_API_URL, { signal })
  if (!Array.isArray(body) || !body.every(isConsultationRecord)) {
    throw new Error('Le serveur a retourné une liste de consultations au format inattendu.')
  }
  return body
}

export async function createConsultation(payload) {
  const { body, status } = await requestJson(CONSULTATIONS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (status !== 201) {
    throw new ConsultationApiError(
      `Le serveur a retourné un statut inattendu (HTTP ${status}).`,
      status,
    )
  }
  return validateSavedRecord(body)
}

export async function updateConsultation(id, payload) {
  const { body, status } = await requestJson(
    `${CONSULTATIONS_API_URL}/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  )

  if (status !== 200) {
    throw new ConsultationApiError(
      `Le serveur a retourné un statut inattendu (HTTP ${status}).`,
      status,
    )
  }
  return validateSavedRecord(body, id)
}

export async function deleteConsultation(id) {
  const { body, status } = await requestJson(
    `${CONSULTATIONS_API_URL}/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )

  if (status !== 200) {
    throw new ConsultationApiError(
      `Le serveur a retourné un statut inattendu (HTTP ${status}).`,
      status,
    )
  }
  if (!body || typeof body.message !== 'string') {
    throw new Error('Le serveur a supprimé la consultation, mais sa réponse est inattendue.')
  }
  return body.message
}

export function mapConsultationRecord(record, patient = null) {
  const firstName = record.Prenom ?? patient?.Prenom ?? ''
  const lastName = record.Nom ?? patient?.Nom ?? ''
  const patientName =
    [firstName, lastName].filter(Boolean).join(' ') || patient?.nom || ''
  return {
    id: String(record.no_Consultation),
    patientId: record.Id_Patient == null ? '' : String(record.Id_Patient),
    patientName,
    initials: patientName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase('fr'))
      .join('') || 'PT',
    doctor: record.Nom_Prenom_medecin,
    telephone:
      record.Telephone ?? record.Tel_Patient ?? patient?.Tel ?? patient?.telephone ?? '',
    poids: record.Poids == null ? '' : String(record.Poids),
    taille: record.Taille_cm == null ? '' : String(record.Taille_cm),
    diagnostic: record.Diagnostique ?? '',
    dateIso: record.Date_Consultation ? record.Date_Consultation.slice(0, 10) : '',
  }
}

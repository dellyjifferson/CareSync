const PRESCRIPTIONS_API_URL = 'http://localhost:3000/api/prescriptions'

class PrescriptionApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'PrescriptionApiError'
    this.status = status
  }
}

function isPrescriptionRecord(record) {
  return (
    record &&
    typeof record === 'object' &&
    Number.isInteger(record.no_consultation) &&
    typeof record.prescription === 'string'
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
    throw new PrescriptionApiError(
      detail ? `${detail} (HTTP ${response.status})` : `Erreur HTTP ${response.status}.`,
      response.status,
    )
  }

  return { body, status: response.status }
}

export async function getPrescriptions(signal) {
  const { body } = await requestJson(PRESCRIPTIONS_API_URL, { signal })
  if (!Array.isArray(body) || !body.every(isPrescriptionRecord)) {
    throw new Error('Le serveur a retourné une liste de prescriptions au format inattendu.')
  }
  return body
}

export async function createPrescription(payload) {
  const { body, status } = await requestJson(PRESCRIPTIONS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (status !== 201) {
    throw new PrescriptionApiError(
      `Le serveur a retourné un statut inattendu (HTTP ${status}).`,
      status,
    )
  }
  if (
    !body ||
    body.no_consultation !== Number(payload.no_consultation) ||
    body.prescription !== payload.prescription
  ) {
    throw new Error('Le serveur a répondu avec une prescription au format inattendu.')
  }
  return body
}

export async function updatePrescription(consultationId, oldText, newText) {
  const { body, status } = await requestJson(PRESCRIPTIONS_API_URL, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      no_consultation: Number(consultationId),
      ancienne_prescription: oldText,
      prescription: newText,
    }),
  })

  if (status !== 200) {
    throw new PrescriptionApiError(
      `Le serveur a retourné un statut inattendu (HTTP ${status}).`,
      status,
    )
  }
  if (
    !body ||
    body.no_consultation !== Number(consultationId) ||
    body.prescription !== newText
  ) {
    throw new Error('Le serveur a répondu avec une prescription au format inattendu.')
  }
  return body
}

export async function deletePrescription(consultationId, text) {
  const { body, status } = await requestJson(PRESCRIPTIONS_API_URL, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      no_consultation: Number(consultationId),
      prescription: text,
    }),
  })

  if (status !== 200) {
    throw new PrescriptionApiError(
      `Le serveur a retourné un statut inattendu (HTTP ${status}).`,
      status,
    )
  }
  if (!body || typeof body.message !== 'string') {
    throw new Error('Le serveur a supprimé la prescription, mais sa réponse est inattendue.')
  }
  return body.message
}

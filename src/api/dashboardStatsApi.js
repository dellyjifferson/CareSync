const API_BASE_URL = 'http://localhost:3000/api'

const DASHBOARD_COLLECTIONS = [
  { key: 'patients', label: 'Patients suivis', endpoint: 'patients' },
  { key: 'consultations', label: 'Consultations', endpoint: 'consultations' },
  { key: 'prescriptions', label: 'Prescriptions', endpoint: 'prescriptions' },
  { key: 'users', label: 'Équipe médicale', endpoint: 'utilisateurs' },
]

async function getCollectionCount(endpoint, signal) {
  const response = await fetch(`${API_BASE_URL}/${endpoint}`, { signal })
  let body

  try {
    body = await response.json()
  } catch {
    throw new Error('La réponse du serveur n’est pas un JSON valide.')
  }

  if (!response.ok) {
    const detail = typeof body?.error === 'string' ? body.error : ''
    throw new Error(
      detail ? `${detail} (HTTP ${response.status})` : `Erreur HTTP ${response.status}.`,
    )
  }
  if (!Array.isArray(body)) {
    throw new Error('Le serveur a retourné une liste au format inattendu.')
  }

  return body.length
}

export async function getDashboardStats(signal) {
  const results = await Promise.all(
    DASHBOARD_COLLECTIONS.map(async ({ key, label, endpoint }) => {
      try {
        return { key, label, count: await getCollectionCount(endpoint, signal) }
      } catch (error) {
        if (signal.aborted) return { key, label, cancelled: true }
        return { key, label, error: error.message }
      }
    }),
  )

  return {
    counts: Object.fromEntries(
      results.filter((result) => result.count !== undefined)
        .map(({ key, count }) => [key, count]),
    ),
    errors: results
      .filter((result) => result.error)
      .map(({ label, error }) => `${label} : ${error}`),
  }
}

const USERS_API_URL = 'http://localhost:3000/api/utilisateurs'

const API_ROLES = {
  Administrateur: 'Administrateur',
  Médecin: 'Medecin',
  Secrétaire: 'Secretaire',
}

function isApiUserRecord(user) {
  return (
    user &&
    typeof user === 'object' &&
    Number.isInteger(user.Id_Utilisateur) &&
    typeof user.nomUtilisateur === 'string' &&
    typeof user.role === 'string'
  )
}

export function mapApiRole(role) {
  const normalizedRole = role
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('fr')

  if (normalizedRole === 'administrateur') return 'Administrateur'
  if (normalizedRole === 'medecin') return 'Médecin'
  if (normalizedRole === 'secretaire') return 'Secrétaire'
  throw new Error(`Le rôle « ${role} » renvoyé par le serveur n’est pas reconnu.`)
}

function mapApiUser(user) {
  if (!isApiUserRecord(user)) {
    throw new Error('Le serveur a répondu avec un compte utilisateur au format inattendu.')
  }

  return {
    id: String(user.Id_Utilisateur),
    nom: user.nomUtilisateur,
    role: mapApiRole(user.role),
  }
}

function toApiRole(role) {
  const apiRole = API_ROLES[role]
  if (!apiRole) {
    throw new Error('Le rôle sélectionné n’est pas pris en charge par le serveur.')
  }
  return apiRole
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
    throw new Error(
      detail ? `${detail} (HTTP ${response.status})` : `Erreur HTTP ${response.status}.`,
    )
  }

  return { body, status: response.status }
}

export async function getUsers(signal) {
  const { body } = await requestJson(USERS_API_URL, { signal })
  if (!Array.isArray(body)) {
    throw new Error('Le serveur a retourné une liste d’utilisateurs au format inattendu.')
  }
  return body.map(mapApiUser)
}

export async function createUser(payload) {
  const requestBody = {
    nomUtilisateur: payload.nom.trim(),
    motPasse: payload.motDePasse,
    role: toApiRole(payload.role),
  }
  const { body, status } = await requestJson(USERS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  })

  if (status !== 201) {
    throw new Error(`Le serveur a retourné un statut inattendu (HTTP ${status}).`)
  }
  return mapApiUser(body)
}

export async function updateUser(id, payload) {
  const requestBody = {
    nomUtilisateur: payload.nom.trim(),
    role: toApiRole(payload.role),
  }
  if (payload.motDePasse) {
    requestBody.motPasse = payload.motDePasse
  }

  const { body, status } = await requestJson(
    `${USERS_API_URL}/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    },
  )

  if (status !== 200) {
    throw new Error(`Le serveur a retourné un statut inattendu (HTTP ${status}).`)
  }
  const user = mapApiUser(body)
  if (user.id !== String(id)) {
    throw new Error('Le serveur a modifié un compte utilisateur inattendu.')
  }
  return user
}

export async function deleteUser(id) {
  const { body, status } = await requestJson(
    `${USERS_API_URL}/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )

  if (status !== 200) {
    throw new Error(`Le serveur a retourné un statut inattendu (HTTP ${status}).`)
  }
  if (!body || typeof body.message !== 'string') {
    throw new Error('Le serveur a supprimé le compte, mais sa réponse est inattendue.')
  }
  return body.message
}

export async function getDoctors(signal) {
  const users = await getUsers(signal)
  return users
    .filter((user) => user.role === 'Médecin')
    .map((user) => ({ id: user.id, nom: user.nom }))
}

const LOGIN_API_URL = 'http://localhost:3000/api/utilisateurs/login'
import { mapApiRole } from './userApi.js'

export async function authenticateUser(nomUtilisateur, motPasse) {
  let response
  try {
    response = await fetch(LOGIN_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nomUtilisateur, motPasse }),
    })
  } catch {
    throw new Error('Impossible de contacter le serveur de connexion.')
  }

  let body
  try {
    body = await response.json()
  } catch {
    if (response.ok) {
      throw new Error('La réponse du serveur de connexion n’est pas un JSON valide.')
    }
  }

  if (!response.ok) {
    const detail = typeof body?.error === 'string' ? body.error : ''
    throw new Error(
      detail ? `${detail} (HTTP ${response.status})` : `Erreur HTTP ${response.status}.`,
    )
  }

  const user = body?.utilisateur
  if (!user || !Number.isInteger(user.Id_Utilisateur) || typeof user.nomUtilisateur !== 'string' || typeof user.role !== 'string') {
    throw new Error('Le serveur a répondu avec un compte utilisateur au format inattendu.')
  }

  return {
    id: String(user.Id_Utilisateur),
    nom: user.nomUtilisateur,
    role: mapApiRole(user.role),
  }
}

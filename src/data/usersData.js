const USERS_STORAGE_KEY = 'caresync_users_v1'
const SESSION_STORAGE_KEY = 'caresync_session_v1'

export const ROLES = ['Administrateur', 'Médecin', 'Secrétaire']

// Pages accessibles pour chaque rôle.
const PAGE_ACCESS = {
  overview: ['Administrateur', 'Médecin', 'Secrétaire'],
  patients: ['Administrateur', 'Médecin', 'Secrétaire'],
  consultations: ['Administrateur', 'Médecin', 'Secrétaire'],
  prescriptions: ['Administrateur', 'Médecin'],
  equipe: ['Administrateur', 'Médecin', 'Secrétaire'],
  utilisateurs: ['Administrateur'],
}

export const INITIAL_USERS = [
  {
    id: 'USR-001',
    nom: 'Jean Delly',
    email: 'admin@caresync.ht',
    motDePasse: 'admin123',
    role: 'Administrateur',
  },
  {
    id: 'USR-002',
    nom: 'Claire Pierre',
    email: 'medecin@caresync.ht',
    motDePasse: 'medecin123',
    role: 'Médecin',
  },
  {
    id: 'USR-003',
    nom: 'Rose Michel',
    email: 'secretaire@caresync.ht',
    motDePasse: 'secretaire123',
    role: 'Secrétaire',
  },
]

export function canAccess(user, page) {
  return Boolean(user && PAGE_ACCESS[page]?.includes(user.role))
}

export function findUserByCredentials(users, email, motDePasse) {
  const normalizedEmail = email.trim().toLowerCase()
  return users.find(
    (user) => user.email.toLowerCase() === normalizedEmail && user.motDePasse === motDePasse,
  )
}

export function getInitials(nom) {
  const initials = String(nom || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toLocaleUpperCase('fr'))
    .join('')
  return initials || '?'
}

export function generateUserId(users) {
  const maxNumber = users.reduce((max, user) => {
    const number = Number.parseInt(user.id.replace('USR-', ''), 10)
    return Number.isNaN(number) ? max : Math.max(max, number)
  }, 0)
  return `USR-${String(maxNumber + 1).padStart(3, '0')}`
}

export function loadUsers() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(USERS_STORAGE_KEY))
    if (!Array.isArray(saved) || saved.length === 0) return INITIAL_USERS
    const valid = saved.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.nom === 'string' &&
        typeof item.email === 'string' &&
        typeof item.motDePasse === 'string' &&
        ROLES.includes(item.role),
    )
    return valid.length > 0 ? valid : INITIAL_USERS
  } catch {
    return INITIAL_USERS
  }
}

export function saveUsers(users) {
  try {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
  } catch {
    // Ignore storage errors (private mode or quota)
  }
}

export function loadSessionUserId() {
  try {
    return window.localStorage.getItem(SESSION_STORAGE_KEY)
  } catch {
    return null
  }
}

export function saveSessionUserId(userId) {
  try {
    if (userId) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, userId)
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors (private mode or quota)
  }
}

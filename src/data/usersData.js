export const ROLES = ['Administrateur', 'Médecin', 'Secrétaire']

// Pages accessibles pour chaque rôle.
const PAGE_ACCESS = {
  overview: ['Administrateur', 'Médecin', 'Secrétaire'],
  patients: ['Administrateur', 'Médecin', 'Secrétaire'],
  consultations: ['Administrateur', 'Médecin', 'Secrétaire'],
  prescriptions: ['Administrateur', 'Médecin', 'Secrétaire'],
  equipe: ['Administrateur', 'Médecin', 'Secrétaire'],
  utilisateurs: ['Administrateur'],
}

export function canAccess(user, page) {
  return Boolean(user && PAGE_ACCESS[page]?.includes(user.role))
}

export function canManageRecords(user) {
  return user?.role === 'Administrateur'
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

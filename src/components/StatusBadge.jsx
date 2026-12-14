import Icon from './Icon.jsx'

const STATUS_META = {
  // Consultations
  'Terminée': { tone: 'success', icon: 'valider' },
  'En cours': { tone: 'info', icon: 'enCours' },
  'À venir': { tone: 'warning', icon: 'horloge' },
  'Annulée': { tone: 'danger', icon: 'annuler' },

  // Rendez-vous
  'Confirmé': { tone: 'success', icon: 'valider' },
  'En attente': { tone: 'warning', icon: 'horloge' },
  'Terminé': { tone: 'info', icon: 'valider' },
  'Annulé': { tone: 'danger', icon: 'annuler' },

  // Prescriptions
  'Active': { tone: 'success', icon: 'valider' },
  'À renouveler': { tone: 'warning', icon: 'horloge' },

  // Rôles / états hospitaliers
  'Administrateur': { tone: 'info', icon: 'comptes' },
  'Médecin': { tone: 'success', icon: 'stethoscope' },
  'Secrétaire': { tone: 'warning', icon: 'horloge' },
  'Admis': { tone: 'success', icon: 'valider' },
  'Urgent': { tone: 'danger', icon: 'alerte' },
}

function StatusBadge({ label, tone, icon }) {
  const mapped = STATUS_META[label] || { tone: 'neutral', icon: 'info' }
  const resolvedTone = tone || mapped.tone
  const resolvedIcon = icon || mapped.icon

  return (
    <span className={`status-badge tone-${resolvedTone}`}>
      <Icon name={resolvedIcon} size={13} strokeWidth={2} />
      <span>{label}</span>
    </span>
  )
}

export default StatusBadge

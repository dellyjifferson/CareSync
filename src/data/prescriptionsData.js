export const PRESCRIPTIONS_STORAGE_KEY = 'caresync_prescriptions_v1'

export const CONSULTATIONS_DATA = [
  {
    id: 'CONS-1042',
    patientId: 'PAT-0248',
    patientName: 'Sophie Pierre',
    initials: 'SP',
    tone: 'lavender',
    doctor: 'Dr. Claire Pierre',
    reason: 'Suivi général',
    dateLabel: 'Aujourd’hui, 09:30',
    dateIso: '2026-12-13',
    status: 'Terminée',
  },
  {
    id: 'CONS-1041',
    patientId: 'PAT-0247',
    patientName: 'Marc Jean',
    initials: 'MJ',
    tone: 'mint',
    doctor: 'Dr. Paul Joseph',
    reason: 'Contrôle de routine',
    dateLabel: 'Aujourd’hui, 10:15',
    dateIso: '2026-12-13',
    status: 'En cours',
  },
  {
    id: 'CONS-1040',
    patientId: 'PAT-0246',
    patientName: 'Nadia Louis',
    initials: 'NL',
    tone: 'peach',
    doctor: 'Dr. Claire Pierre',
    reason: 'Consultation de suivi',
    dateLabel: 'Aujourd’hui, 11:00',
    dateIso: '2026-12-13',
    status: 'À venir',
  },
  {
    id: 'CONS-1039',
    patientId: 'PAT-0245',
    patientName: 'David Gervais',
    initials: 'DG',
    tone: 'blue',
    doctor: 'Dr. Samuel Petiote',
    reason: 'Évaluation médicale',
    dateLabel: 'Aujourd’hui, 11:45',
    dateIso: '2026-12-13',
    status: 'À venir',
  },
  {
    id: 'CONS-1038',
    patientId: 'PAT-0244',
    patientName: 'Marie-Ange Joseph',
    initials: 'MA',
    tone: 'lavender',
    doctor: 'Dr. Paul Joseph',
    reason: 'Suivi hypertension',
    dateLabel: '12 déc. 2026, 14:20',
    dateIso: '2026-12-12',
    status: 'Terminée',
  },
  {
    id: 'CONS-1037',
    patientId: 'PAT-0243',
    patientName: 'Jean-Luc Saint-Vil',
    initials: 'JL',
    tone: 'mint',
    doctor: 'Dr. Samuel Petiote',
    reason: 'Douleurs gastriques',
    dateLabel: '11 déc. 2026, 16:00',
    dateIso: '2026-12-11',
    status: 'Terminée',
  },
]

export const PRESCRIPTION_STATUSES = ['Active', 'À renouveler', 'Terminée']

export const INITIAL_PRESCRIPTIONS = [
  {
    id: 'PRES-0082',
    consultationId: 'CONS-1042',
    medicament: 'Amoxicilline 500 mg',
    posologie: '1 gélule matin et soir pendant les repas',
    duree: '7 jours',
    datePrescription: '2026-12-13',
    statut: 'Active',
    instructions: 'Poursuivre le traitement jusqu’à la fin même si les symptômes disparaissent.',
  },
  {
    id: 'PRES-0081',
    consultationId: 'CONS-1042',
    medicament: 'Paracétamol 1000 mg',
    posologie: '1 comprimé toutes les 6 heures si fièvre ou douleur',
    duree: '5 jours',
    datePrescription: '2026-12-13',
    statut: 'Active',
    instructions: 'Ne pas dépasser 3 g par 24 heures.',
  },
  {
    id: 'PRES-0080',
    consultationId: 'CONS-1041',
    medicament: 'Vitamine D3 1000 UI',
    posologie: '1 capsule par jour au petit-déjeuner',
    duree: '30 jours',
    datePrescription: '2026-12-13',
    statut: 'Active',
    instructions: 'Contrôle biologique prévu au prochain rendez-vous.',
  },
  {
    id: 'PRES-0079',
    consultationId: 'CONS-1038',
    medicament: 'Amlodipine 5 mg',
    posologie: '1 comprimé le matin à heure fixe',
    duree: '30 jours',
    datePrescription: '2026-12-12',
    statut: 'À renouveler',
    instructions: 'Surveiller la tension artérielle deux fois par semaine.',
  },
  {
    id: 'PRES-0078',
    consultationId: 'CONS-1037',
    medicament: 'Oméprazole 20 mg',
    posologie: '1 gélule le matin à jeun, 30 min avant le repas',
    duree: '14 jours',
    datePrescription: '2026-12-11',
    statut: 'Active',
    instructions: 'Éviter les aliments trop épicés et les boissons acides.',
  },
  {
    id: 'PRES-0077',
    consultationId: 'CONS-1040',
    medicament: 'Ibuprofène 400 mg',
    posologie: '1 comprimé matin et soir au cours du repas',
    duree: '5 jours',
    datePrescription: '2026-12-08',
    statut: 'Terminée',
    instructions: 'Arrêter en cas de gêne gastrique et contacter le médecin.',
  },
]

export function loadPrescriptions() {
  try {
    const raw = window.localStorage.getItem(PRESCRIPTIONS_STORAGE_KEY)
    if (!raw) return INITIAL_PRESCRIPTIONS
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return INITIAL_PRESCRIPTIONS
    return parsed
  } catch {
    return INITIAL_PRESCRIPTIONS
  }
}

export function savePrescriptions(prescriptions) {
  try {
    window.localStorage.setItem(PRESCRIPTIONS_STORAGE_KEY, JSON.stringify(prescriptions))
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function generatePrescriptionId(prescriptions) {
  const maxNumber = prescriptions.reduce((max, item) => {
    const match = String(item.id).match(/(\d+)$/)
    const num = match ? Number.parseInt(match[1], 10) : 0
    return Number.isNaN(num) ? max : Math.max(max, num)
  }, 82)
  return `PRES-${String(maxNumber + 1).padStart(4, '0')}`
}

export function formatPrescriptionDate(isoDate) {
  if (!isoDate) return '—'
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function getTodayIsoDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}


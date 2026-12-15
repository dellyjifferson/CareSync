import { CONSULTATIONS_DATA } from './prescriptionsData.js'

export const CONSULTATIONS_STORAGE_KEY = 'caresync_consultations_v1'
export const APPOINTMENTS_STORAGE_KEY = 'caresync_appointments_v1'

export const CONSULTATION_STATUSES = ['À venir', 'En cours', 'Terminée', 'Annulée']
export const APPOINTMENT_STATUSES = ['En attente', 'Confirmé', 'Terminé', 'Annulé']
export const APPOINTMENT_DURATIONS = [15, 30, 45, 60]

const AVATAR_TONES = ['lavender', 'mint', 'peach', 'blue']

export const PATIENTS_DIRECTORY = [
  {
    id: 'PAT-0248',
    nom: 'Sophie Pierre',
    initials: 'SP',
    tone: 'lavender',
    telephone: '+509 3712-4410',
    dossier: 'Suivi médecine générale',
  },
  {
    id: 'PAT-0247',
    nom: 'Marc Jean',
    initials: 'MJ',
    tone: 'mint',
    telephone: '+509 3845-1902',
    dossier: 'Bilan annuel',
  },
  {
    id: 'PAT-0246',
    nom: 'Nadia Louis',
    initials: 'NL',
    tone: 'peach',
    telephone: '+509 4421-8830',
    dossier: 'Suivi post-traitement',
  },
  {
    id: 'PAT-0245',
    nom: 'David Gervais',
    initials: 'DG',
    tone: 'blue',
    telephone: '+509 3619-7254',
    dossier: 'Évaluation clinique',
  },
  {
    id: 'PAT-0244',
    nom: 'Marie-Ange Joseph',
    initials: 'MA',
    tone: 'lavender',
    telephone: '+509 4702-3195',
    dossier: 'Suivi tension artérielle',
  },
  {
    id: 'PAT-0243',
    nom: 'Jean-Luc Saint-Vil',
    initials: 'JL',
    tone: 'mint',
    telephone: '+509 3490-6511',
    dossier: 'Gastro-entérologie',
  },
]

export const DOCTORS_DIRECTORY = [
  { id: 'MED-001', nom: 'Dr. Claire Pierre', specialite: 'Médecine générale' },
  { id: 'MED-002', nom: 'Dr. Paul Joseph', specialite: 'Médecine interne' },
  { id: 'MED-003', nom: 'Dr. Samuel Petiote', specialite: 'Urgences & évaluation' },
]

export function getTodayIsoDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
}

export function getInitials(name) {
  const initials = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase('fr'))
    .join('')
  return initials || 'PT'
}

export function getToneForId(id) {
  const numeric = Number.parseInt(String(id || '').replace(/\D+/g, ''), 10)
  if (Number.isNaN(numeric)) return 'blue'
  return AVATAR_TONES[numeric % AVATAR_TONES.length]
}

export function formatDoctorDisplayName(name) {
  const trimmed = String(name || '').trim()
  if (!trimmed) return ''
  return /^dr\.?\s/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`
}

export function buildDoctorsList(users = []) {
  const map = new Map()
  DOCTORS_DIRECTORY.forEach((doc) => {
    map.set(normalizeText(doc.nom), doc)
  })
  users
    .filter((user) => user?.role === 'Médecin' && user.nom)
    .forEach((user) => {
      const displayName = formatDoctorDisplayName(user.nom)
      const key = normalizeText(displayName)
      if (!map.has(key)) {
        map.set(key, {
          id: user.id,
          nom: displayName,
          specialite: 'Médecin',
        })
      }
    })
  return Array.from(map.values())
}

export function buildPatientsList(consultations = [], appointments = []) {
  const map = new Map()
  PATIENTS_DIRECTORY.forEach((patient) => {
    map.set(patient.id, patient)
  })

  ;[...consultations, ...appointments].forEach((entry) => {
    if (!entry?.patientId || !entry?.patientName) return
    if (!map.has(entry.patientId)) {
      map.set(entry.patientId, {
        id: entry.patientId,
        nom: entry.patientName,
        initials: entry.initials || getInitials(entry.patientName),
        tone: entry.tone || getToneForId(entry.patientId),
        telephone: '',
        dossier: 'Patient associé',
      })
    }
  })

  return Array.from(map.values())
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '—'
  const parts = String(isoDate).split('-')
  if (parts.length !== 3) return isoDate
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTimeLabel(isoDate, heure) {
  if (!isoDate) return '—'
  const today = getTodayIsoDate()
  const baseDate = isoDate === today ? 'Aujourd’hui' : formatDisplayDate(isoDate)
  return heure ? `${baseDate}, ${heure}` : baseDate
}

export function parseTimeToMinutes(timeStr) {
  const match = String(timeStr || '').match(/^(\d{2}):(\d{2})$/)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return hours * 60 + minutes
}

export function formatEndTime(startTime, durationMinutes = 30) {
  const start = parseTimeToMinutes(startTime)
  if (start === null) return ''
  const end = (start + Number(durationMinutes || 30)) % (24 * 60)
  const h = String(Math.floor(end / 60)).padStart(2, '0')
  const m = String(end % 60).padStart(2, '0')
  return `${h}:${m}`
}

export function findAppointmentConflicts(appointments, candidate, excludeId = null) {
  const start = parseTimeToMinutes(candidate.heure)
  if (!candidate.dateIso || start === null) {
    return { doctorConflict: null, patientConflict: null }
  }

  const duration = Number(candidate.duree) || 30
  const end = start + duration

  const activeSameDay = appointments.filter(
    (item) =>
      item.id !== excludeId &&
      item.statut !== 'Annulé' &&
      item.dateIso === candidate.dateIso,
  )

  const overlaps = (item) => {
    const itemStart = parseTimeToMinutes(item.heure)
    if (itemStart === null) return false
    const itemEnd = itemStart + (Number(item.duree) || 30)
    return start < itemEnd && itemStart < end
  }

  const doctorConflict = candidate.doctor
    ? activeSameDay.find(
        (item) =>
          normalizeText(item.doctor) === normalizeText(candidate.doctor) && overlaps(item),
      ) || null
    : null

  const patientConflict = candidate.patientId
    ? activeSameDay.find(
        (item) => item.patientId === candidate.patientId && overlaps(item),
      ) || null
    : null

  return { doctorConflict, patientConflict }
}

const CONSULTATION_EXTRA_BY_ID = {
  'CONS-1042': {
    heure: '09:30',
    diagnostic: 'Rhinopharyngite aiguë non compliquée',
    observations:
      'Constantes stables (TA 120/75 mmHg, T° 37,6 °C). Antibiothérapie ciblée et hydratation recommandées.',
    rendezVousId: 'RDV-0011',
  },
  'CONS-1041': {
    heure: '10:15',
    diagnostic: 'Bilan général satisfaisant · légère carence en vitamine D',
    observations:
      'Examen cardiopulmonaire normal. Supplémentation en vitamine D3 initiée avec contrôle biologique à 30 jours.',
    rendezVousId: 'RDV-0012',
  },
  'CONS-1040': {
    heure: '11:00',
    diagnostic: 'En attente d’évaluation clinique',
    observations: 'Suivi post-traitement anti-inflammatoire et contrôle de tolérance gastrique.',
    rendezVousId: 'RDV-0013',
  },
  'CONS-1039': {
    heure: '11:45',
    diagnostic: 'En attente d’évaluation médicale',
    observations: 'Première évaluation clinique programmée en fin de matinée.',
    rendezVousId: 'RDV-0014',
  },
  'CONS-1038': {
    heure: '14:20',
    diagnostic: 'Hypertension artérielle essentielle stabilisée',
    observations:
      'TA 130/80 mmHg. Poursuite de l’amlodipine 5 mg le matin et autosurveillance bihebdomadaire.',
    rendezVousId: '',
  },
  'CONS-1037': {
    heure: '16:00',
    diagnostic: 'Gastrite aiguë modérée',
    observations:
      'Sensibilité épigastrique sans signe de gravité. Traitement par IPP prescrit pour 14 jours.',
    rendezVousId: '',
  },
}

const DEFAULT_TODAY = getTodayIsoDate()

export const INITIAL_APPOINTMENTS = [
  {
    id: 'RDV-0011',
    patientId: 'PAT-0248',
    patientName: 'Sophie Pierre',
    initials: 'SP',
    tone: 'lavender',
    doctor: 'Dr. Claire Pierre',
    dateIso: DEFAULT_TODAY,
    heure: '09:30',
    duree: 30,
    motif: 'Suivi général',
    statut: 'Terminé',
    notes: 'Rendez-vous honoré à l’heure.',
  },
  {
    id: 'RDV-0012',
    patientId: 'PAT-0247',
    patientName: 'Marc Jean',
    initials: 'MJ',
    tone: 'mint',
    doctor: 'Dr. Paul Joseph',
    dateIso: DEFAULT_TODAY,
    heure: '10:15',
    duree: 30,
    motif: 'Contrôle de routine',
    statut: 'Confirmé',
    notes: 'Patient arrivé en salle d’attente.',
  },
  {
    id: 'RDV-0013',
    patientId: 'PAT-0246',
    patientName: 'Nadia Louis',
    initials: 'NL',
    tone: 'peach',
    doctor: 'Dr. Claire Pierre',
    dateIso: DEFAULT_TODAY,
    heure: '11:00',
    duree: 30,
    motif: 'Consultation de suivi',
    statut: 'Confirmé',
    notes: 'Apporter les derniers résultats d’analyses.',
  },
  {
    id: 'RDV-0014',
    patientId: 'PAT-0245',
    patientName: 'David Gervais',
    initials: 'DG',
    tone: 'blue',
    doctor: 'Dr. Samuel Petiote',
    dateIso: DEFAULT_TODAY,
    heure: '11:45',
    duree: 30,
    motif: 'Évaluation médicale',
    statut: 'En attente',
    notes: 'Confirmation téléphonique en attente.',
  },
  {
    id: 'RDV-0015',
    patientId: 'PAT-0244',
    patientName: 'Marie-Ange Joseph',
    initials: 'MA',
    tone: 'lavender',
    doctor: 'Dr. Paul Joseph',
    dateIso: '2026-12-14',
    heure: '09:00',
    duree: 30,
    motif: 'Contrôle tensionnel',
    statut: 'Confirmé',
    notes: 'Vérifier le carnet de relevés de tension.',
  },
  {
    id: 'RDV-0016',
    patientId: 'PAT-0243',
    patientName: 'Jean-Luc Saint-Vil',
    initials: 'JL',
    tone: 'mint',
    doctor: 'Dr. Samuel Petiote',
    dateIso: '2026-12-15',
    heure: '15:00',
    duree: 30,
    motif: 'Suivi gastrologique',
    statut: 'Annulé',
    notes: 'Annulé à la demande du patient pour report.',
  },
]

export const INITIAL_CONSULTATIONS = CONSULTATIONS_DATA.map((item) => {
  const extra = CONSULTATION_EXTRA_BY_ID[item.id] || {}
  const dateIso = item.dateIso === '2026-12-13' ? DEFAULT_TODAY : item.dateIso
  return {
    id: item.id,
    patientId: item.patientId,
    patientName: item.patientName,
    initials: item.initials || getInitials(item.patientName),
    tone: item.tone || getToneForId(item.patientId),
    doctor: item.doctor,
    reason: item.reason,
    dateIso,
    heure: extra.heure || '09:00',
    status: item.status,
    diagnostic: extra.diagnostic || '',
    observations: extra.observations || '',
    rendezVousId: extra.rendezVousId || '',
  }
})

function isValidConsultation(item) {
  return (
    item &&
    typeof item.id === 'string' &&
    typeof item.patientId === 'string' &&
    typeof item.patientName === 'string' &&
    typeof item.doctor === 'string' &&
    typeof item.reason === 'string' &&
    typeof item.dateIso === 'string'
  )
}

function isValidAppointment(item) {
  return (
    item &&
    typeof item.id === 'string' &&
    typeof item.patientId === 'string' &&
    typeof item.patientName === 'string' &&
    typeof item.doctor === 'string' &&
    typeof item.motif === 'string' &&
    typeof item.dateIso === 'string' &&
    typeof item.heure === 'string'
  )
}

export function loadConsultationsState() {
  try {
    const rawConsultations = window.localStorage.getItem(CONSULTATIONS_STORAGE_KEY)
    const rawAppointments = window.localStorage.getItem(APPOINTMENTS_STORAGE_KEY)

    let consultations = INITIAL_CONSULTATIONS
    if (rawConsultations) {
      const parsed = JSON.parse(rawConsultations)
      if (!Array.isArray(parsed)) {
        throw new Error('Format invalide pour les consultations enregistrées.')
      }
      consultations = parsed.filter(isValidConsultation)
    }

    let appointments = INITIAL_APPOINTMENTS
    if (rawAppointments) {
      const parsed = JSON.parse(rawAppointments)
      if (!Array.isArray(parsed)) {
        throw new Error('Format invalide pour les rendez-vous enregistrés.')
      }
      appointments = parsed.filter(isValidAppointment)
    }

    return { consultations, appointments, error: '' }
  } catch (error) {
    return {
      consultations: INITIAL_CONSULTATIONS,
      appointments: INITIAL_APPOINTMENTS,
      error:
        error instanceof Error
          ? error.message
          : 'Impossible de charger les consultations et rendez-vous locaux.',
    }
  }
}

export function loadAppointmentsState() {
  try {
    const rawAppointments = window.localStorage.getItem(APPOINTMENTS_STORAGE_KEY)
    if (!rawAppointments) return { appointments: INITIAL_APPOINTMENTS, error: '' }

    const parsed = JSON.parse(rawAppointments)
    if (!Array.isArray(parsed)) {
      throw new Error('Format invalide pour les rendez-vous enregistrés.')
    }
    return { appointments: parsed.filter(isValidAppointment), error: '' }
  } catch (error) {
    return {
      appointments: INITIAL_APPOINTMENTS,
      error:
        error instanceof Error
          ? error.message
          : 'Impossible de charger les rendez-vous locaux.',
    }
  }
}

export function saveConsultations(consultations) {
  try {
    window.localStorage.setItem(CONSULTATIONS_STORAGE_KEY, JSON.stringify(consultations))
    return true
  } catch {
    return false
  }
}

export function saveAppointments(appointments) {
  try {
    window.localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(appointments))
    return true
  } catch {
    return false
  }
}

export function generateConsultationId(consultations) {
  const maxNumber = consultations.reduce((max, item) => {
    const match = String(item.id).match(/(\d+)$/)
    const num = match ? Number.parseInt(match[1], 10) : 0
    return Number.isNaN(num) ? max : Math.max(max, num)
  }, 1042)
  return `CONS-${String(maxNumber + 1).padStart(4, '0')}`
}

export function generateAppointmentId(appointments) {
  const maxNumber = appointments.reduce((max, item) => {
    const match = String(item.id).match(/(\d+)$/)
    const num = match ? Number.parseInt(match[1], 10) : 0
    return Number.isNaN(num) ? max : Math.max(max, num)
  }, 16)
  return `RDV-${String(maxNumber + 1).padStart(4, '0')}`
}

export function matchesQueryFields(fields, query) {
  const normalizedQuery = normalizeText(query).trim()
  if (!normalizedQuery) return true

  const normalizedFields = fields.map(normalizeText).filter(Boolean)
  if (normalizedFields.some((field) => field.includes(normalizedQuery))) {
    return true
  }

  const queryTokens = normalizedQuery.split(/[\s.,'’()/-]+/).filter(Boolean)
  if (queryTokens.length === 0) return false

  const fieldWords = normalizedFields.flatMap((field) =>
    field.split(/[\s.,'’()/-]+/).filter((word) => word && word !== 'dr'),
  )

  return queryTokens.every((token) =>
    fieldWords.some((word) => word.startsWith(token)),
  )
}

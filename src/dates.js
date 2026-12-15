// L'API renvoie les dates sous la forme "2026-12-08" ou "2026-12-08T05:00:00.000Z".
// On garde seulement la partie "AAAA-MM-JJ", utilisable dans un <input type="date">.
export function dateCourte(valeur) {
  return valeur ? String(valeur).slice(0, 10) : ''
}

// "2026-12-08" -> "08/12/2026"
export function formatDate(valeur) {
  if (!valeur) return '—'
  const [annee, mois, jour] = dateCourte(valeur).split('-')
  return `${jour}/${mois}/${annee}`
}

// Date du jour au format "AAAA-MM-JJ" (heure locale).
export function aujourdhui() {
  const date = new Date()
  const mois = String(date.getMonth() + 1).padStart(2, '0')
  const jour = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${mois}-${jour}`
}

// Une consultation datée après aujourd'hui est un rendez-vous à venir.
export function estAVenir(consultation) {
  return dateCourte(consultation.Date_Consultation) > aujourdhui()
}

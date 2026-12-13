import Icon from './Icon.jsx'

const consultations = [
  {
    name: 'Sophie Pierre',
    initials: 'SP',
    tone: 'lavender',
    id: 'PAT-0248',
    doctor: 'Dr. Claire Pierre',
    reason: 'Suivi général',
    date: 'Aujourd’hui, 09:30',
    status: 'Terminée',
  },
  {
    name: 'Marc Jean',
    initials: 'MJ',
    tone: 'mint',
    id: 'PAT-0247',
    doctor: 'Dr. Paul Joseph',
    reason: 'Contrôle de routine',
    date: 'Aujourd’hui, 10:15',
    status: 'En cours',
  },
  {
    name: 'Nadia Louis',
    initials: 'NL',
    tone: 'peach',
    id: 'PAT-0246',
    doctor: 'Dr. Claire Pierre',
    reason: 'Consultation de suivi',
    date: 'Aujourd’hui, 11:00',
    status: 'À venir',
  },
  {
    name: 'David Gervais',
    initials: 'DG',
    tone: 'blue',
    id: 'PAT-0245',
    doctor: 'Dr. Samuel Petiote',
    reason: 'Évaluation médicale',
    date: 'Aujourd’hui, 11:45',
    status: 'À venir',
  },
]

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
}

function getStatusClass(status) {
  return `status-${normalizeText(status).replace(/\s+/g, '-')}`
}

function RecentConsultations({ searchTerm }) {
  const normalizedSearch = normalizeText(searchTerm).trim()
  const filteredConsultations = consultations.filter((consultation) =>
    normalizeText(
      `${consultation.name} ${consultation.id} ${consultation.doctor} ${consultation.reason}`,
    ).includes(normalizedSearch),
  )

  return (
    <section className="panel consultations-panel" aria-labelledby="consultations-title">
      <div className="panel-header">
        <div>
          <div className="eyebrow">ACTIVITÉ DU JOUR</div>
          <h2 id="consultations-title">Consultations récentes</h2>
        </div>
        <button className="text-button" type="button" disabled title="Section en préparation">
          Tout afficher <Icon name="fleche" size={16} />
        </button>
      </div>

      <div className="table-scroll">
        <table className="consultations-table">
          <thead>
            <tr>
              <th scope="col">Patient</th>
              <th scope="col">Médecin</th>
              <th scope="col">Motif</th>
              <th scope="col">Horaire</th>
              <th scope="col">Statut</th>
            </tr>
          </thead>
          <tbody>
            {filteredConsultations.map((consultation) => (
              <tr key={consultation.id}>
                <td>
                  <div className="patient-cell">
                    <span className={`patient-avatar avatar-${consultation.tone}`}>
                      {consultation.initials}
                    </span>
                    <span className="patient-info">
                      <strong>{consultation.name}</strong>
                      <small>{consultation.id}</small>
                    </span>
                  </div>
                </td>
                <td>{consultation.doctor}</td>
                <td>{consultation.reason}</td>
                <td className="appointment-date">{consultation.date}</td>
                <td>
                  <span className={`status ${getStatusClass(consultation.status)}`}>
                    <span />
                    {consultation.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredConsultations.length === 0 && (
          <div className="empty-search">
            Aucun résultat pour « {searchTerm} ».
          </div>
        )}
      </div>
      <div className="table-footer">
        <span>
          {filteredConsultations.length} consultation{filteredConsultations.length > 1 ? 's' : ''}
          {normalizedSearch ? ' trouvée' : ' affichée'}
          {filteredConsultations.length > 1 ? 's' : ''}
        </span>
        <span className="table-footer-date">Données de démonstration</span>
      </div>
    </section>
  )
}

export default RecentConsultations

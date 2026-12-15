import { formatDateTimeLabel, getInitials } from '../data/consultationsData.js'
import Icon from './Icon.jsx'

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
}

function RecentConsultations({
  searchTerm,
  consultations = [],
  error = '',
  isLoading = false,
  onViewAll,
}) {
  const normalizedSearch = normalizeText(searchTerm).trim()
  const filteredConsultations = consultations.filter((consultation) =>
    normalizeText(
      `${consultation.patientName} ${consultation.patientId} ${consultation.doctor} ${consultation.diagnostic}`,
    ).includes(normalizedSearch),
  )

  const displayedConsultations = filteredConsultations.slice(0, 5)

  return (
    <section className="panel panel-flush" aria-labelledby="consultations-title">
      <div className="panel-header">
        <div>
          <div className="eyebrow">Activité médicale</div>
          <h2 id="consultations-title">Consultations récentes</h2>
        </div>
        {onViewAll && (
          <button className="text-button" type="button" onClick={onViewAll}>
            Tout afficher
            <Icon name="fleche" size={16} />
          </button>
        )}
      </div>

      <div className="table-scroll">
        <table className="sih-table">
          <thead>
            <tr>
              <th scope="col">Patient</th>
              <th scope="col">Médecin</th>
              <th scope="col">Diagnostic</th>
              <th scope="col">Date</th>
            </tr>
          </thead>
          <tbody>
            {displayedConsultations.map((consultation) => (
              <tr key={consultation.id}>
                <td>
                  <div className="patient-cell">
                    <span className="patient-avatar">
                      {consultation.initials || getInitials(consultation.patientName)}
                    </span>
                    <span className="patient-info">
                      <strong>{consultation.patientName}</strong>
                      <small>{consultation.patientId}</small>
                    </span>
                  </div>
                </td>
                <td>{consultation.doctor}</td>
                <td>{consultation.diagnostic || '—'}</td>
                <td className="appointment-date">
                  {formatDateTimeLabel(consultation.dateIso)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {isLoading ? (
          <div className="module-loading-state" role="status" aria-live="polite">
            <div className="loading-row-skeleton" />
            <div className="loading-row-skeleton" />
          </div>
        ) : error ? (
          <div className="module-error-banner" role="alert">
            Impossible de charger les consultations : {error}
          </div>
        ) : displayedConsultations.length === 0 && (
          <div className="empty-state-box">
            <p>
              {normalizedSearch
                ? `Aucun résultat pour « ${searchTerm} ».`
                : 'Aucune consultation récente enregistrée.'}
            </p>
          </div>
        )}
      </div>

      <div className="table-footer">
        <span>
          {displayedConsultations.length} consultation
          {displayedConsultations.length > 1 ? 's' : ''}
          {normalizedSearch ? ' trouvée' : ' affichée'}
          {displayedConsultations.length > 1 ? 's' : ''}
        </span>
        <span>
          {filteredConsultations.length} au total
        </span>
      </div>
    </section>
  )
}

export default RecentConsultations

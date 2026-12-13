import Icon from './Icon.jsx'

function MetricCard({ label, value, note, icon, tone, trend, onClick }) {
  return (
    <article
      className={`metric-card tone-${tone}${onClick ? ' metric-card-clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onClick()
              }
            }
          : undefined
      }
    >
      <div className="metric-card-top">
        <span className="metric-icon">
          <Icon name={icon} size={21} strokeWidth={1.7} />
        </span>
        <span className="metric-period">Ce mois</span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-label">{label}</div>
      <div className="metric-foot">
        <span className="metric-trend">
          <Icon name="tendance" size={14} />
          {trend}
        </span>
        <span>{note}</span>
      </div>
    </article>
  )
}

export default MetricCard

import Icon from './Icon.jsx'

const TONE_MAP = {
  blue: 'info',
  mint: 'success',
  peach: 'warning',
  lavender: 'info',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
}

function MetricCard({ label, value, note, icon, tone = 'info', trend, onClick }) {
  const semanticTone = TONE_MAP[tone] || 'info'
  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className="kpi-cell"
      onClick={onClick}
    >
      <div className="kpi-content">
        <span className="kpi-label">{label}</span>
        <div className="kpi-value">{value}</div>
        <div className="kpi-meta">
          {trend && <span className={`kpi-trend tone-${semanticTone}`}>{trend}</span>}
          {note && <span>· {note}</span>}
        </div>
      </div>
      <span className={`kpi-icon tone-${semanticTone}`} aria-hidden="true">
        <Icon name={icon} size={19} strokeWidth={1.8} />
      </span>
    </Tag>
  )
}

export default MetricCard

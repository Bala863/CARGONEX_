export default function MetricCard({ label, value, caption, highlight = false, icon: Icon }) {
  return (
    <div className={`kpi-card ${highlight ? 'highlight' : ''}`}>
      <div className="kpi-label">
        <span>{label}</span>
        {Icon && <Icon size={14} color={highlight ? '#00d4ff' : '#64748b'} />}
      </div>
      <div className="kpi-value">{value}</div>
      {caption && <div className="kpi-caption">{caption}</div>}
    </div>
  )
}

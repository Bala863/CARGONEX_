export default function NeonCard({ label, value, caption, accent = 'cyan', icon: Icon }) {
  return (
    <div className={`kpi-box accent-${accent}`}>
      <div className="kpi-top">
        <span>{label}</span>
        {Icon && <Icon size={14} color={accent === 'purple' ? '#A855F7' : accent === 'pink' ? '#FF4ECD' : accent === 'lime' ? '#B6FF5C' : '#00E5FF'} />}
      </div>
      <div className="kpi-val">{value}</div>
      {caption && <div className="kpi-sub">{caption}</div>}
    </div>
  )
}

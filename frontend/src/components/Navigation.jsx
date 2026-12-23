import {
  BarChart3,
  BrainCircuit,
  Cpu,
  Globe2,
  LayoutDashboard,
  SlidersHorizontal,
  Truck,
  Zap,
} from 'lucide-react'

export const NAV_SECTIONS = [
  { id: 'command', label: 'Command Center', icon: LayoutDashboard },
  { id: 'forecast', label: 'AI Forecasting', icon: BrainCircuit },
  { id: 'fleet', label: 'Fleet Management', icon: Truck },
  { id: 'network', label: '3D Route Network', icon: Globe2 },
  { id: 'optimize', label: 'Optimization Engine', icon: Cpu },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'simulation', label: 'What-If Simulation', icon: SlidersHorizontal },
]

export default function Navigation({ activePage, onSelect, onGoLanding, health }) {
  const online = Boolean(health?.ok)

  return (
    <aside className="neon-sidebar">
      <div className="sidebar-brand" onClick={onGoLanding} role="button" tabIndex={0}>
        <div className="brand-orb">
          <Zap size={21} />
        </div>
        <div>
          <div className="brand-name">CARGONEX</div>
          <div className="brand-sub">Neon Intelligence</div>
        </div>
      </div>

      <nav className="nav-stack">
        {NAV_SECTIONS.map((item) => {
          const Icon = item.icon
          const active = activePage === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${active ? 'active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-meta">
        <div style={{ color: '#F5F7FF', fontWeight: 700, marginBottom: '0.32rem' }}>
          <span className={`status-dot ${online ? 'on' : 'off'}`} />
          {online ? 'FastAPI Online' : 'Backend Offline'}
        </div>
        <div><strong style={{ color: '#00E5FF' }}>TEAM NUCLEUS</strong> · PS-TRANS-01</div>
        <div>Infinity Hackathon</div>
        <div style={{ fontSize: '0.68rem', color: '#8f9ac2' }}>
          Gayatri Vidya Parishat Degree &amp; PG College
        </div>
        <div style={{ marginTop: '0.35rem', color: '#B6FF5C', fontSize: '0.68rem', fontWeight: 600 }}>
          Synthetic Prototype Data
        </div>
      </div>
    </aside>
  )
}

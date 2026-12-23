import {
  Activity,
  BarChart3,
  BrainCircuit,
  Cpu,
  Globe2,
  Home,
  Truck,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'home', label: 'Command Home', icon: Home },
  { id: 'network', label: '3D Network', icon: Globe2 },
  { id: 'fleet', label: 'Fleet Management', icon: Truck },
  { id: 'forecast', label: 'AI Forecasting', icon: BrainCircuit },
  { id: 'optimize', label: 'Fleet Optimization', icon: Cpu },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
]

export default function Sidebar({ activeView, onSelect, health }) {
  const apiOnline = Boolean(health?.ok)

  return (
    <aside className="sidebar">
      <div className="brand-box">
        <div className="brand-emblem">
          <Activity size={22} />
        </div>
        <div>
          <div className="brand-title">
            CARGO<span>NEX</span>
          </div>
          <div className="brand-sub">3D Command Centre</div>
        </div>
      </div>

      <nav className="nav-list">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeView === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ color: '#fff', fontWeight: 700, marginBottom: '0.35rem' }}>
          <span className={`status-dot ${apiOnline ? 'online' : 'offline'}`} />
          {apiOnline ? 'Python API Connected' : 'API Offline'}
        </div>
        <div>Team: <strong style={{ color: '#e2e8f0' }}>TEAM NUCLEUS</strong></div>
        <div>Problem ID: <strong style={{ color: '#00d4ff' }}>PS-TRANS-01</strong></div>
        <div style={{ marginTop: '0.35rem', color: '#fcd34d', fontSize: '0.7rem' }}>
          Synthetic Prototype Data
        </div>
      </div>
    </aside>
  )
}

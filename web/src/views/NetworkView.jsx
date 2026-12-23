import { useState } from 'react'
import { Globe2, Info, MapPin } from 'lucide-react'
import NetworkMapScene from '../components/NetworkMapScene'
import SceneErrorBoundary from '../components/SceneCanvas'
import { CORRIDORS, HUBS } from '../data/hubs'

export default function NetworkView({ overview }) {
  const [selectedRoute, setSelectedRoute] = useState('All')

  const routeStats = overview?.route_summary || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div className="view-header">
        <div>
          <h1 className="view-title">
            3D TRANSPORTATION <span>NETWORK</span>
          </h1>
          <p className="view-sub">
            Interactive corridor map connecting Hyderabad, Vijayawada, Visakhapatnam &amp; Chennai
          </p>
        </div>
        <div className="badge-row">
          <span className="pill amber">Conceptual Visualization — Not Live GPS</span>
        </div>
      </div>

      <div className="glass glass-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
        <span style={{ fontSize: '0.76rem', color: '#94a3b8', marginRight: '0.4rem', fontWeight: 600 }}>
          HIGHLIGHT CORRIDOR:
        </span>
        {['All', ...CORRIDORS.map((c) => c.route)].map((route) => (
          <button
            key={route}
            type="button"
            className={selectedRoute === route ? 'btn-primary' : 'btn-ghost'}
            style={{ padding: '0.42rem 0.85rem', fontSize: '0.78rem' }}
            onClick={() => setSelectedRoute(route)}
          >
            {route === 'All' ? 'All Corridors' : route}
          </button>
        ))}
      </div>

      <div className="network-stage">
        <SceneErrorBoundary>
          <NetworkMapScene activeRoute={selectedRoute} />
        </SceneErrorBoundary>

        <div className="hud-float-top">
          <div className="hud-chip">
            <div style={{ color: '#00d4ff', fontWeight: 700, marginBottom: '0.25rem' }}>
              <Globe2 size={13} style={{ display: 'inline', marginRight: 5 }} />
              Controls
            </div>
            Drag to orbit · Scroll to zoom · Right-drag to pan
          </div>
          <div className="hud-chip" style={{ display: 'flex', gap: '0.9rem' }}>
            <span>
              <span style={{ color: '#00d4ff' }}>■</span> Leased Truck
            </span>
            <span>
              <span style={{ color: '#f59e0b' }}>■</span> Spot Truck
            </span>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="glass glass-pad">
          <div className="section-heading">
            <MapPin size={15} /> Distribution Hubs (Illustrative Coordinates)
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Hub</th>
                  <th>Network Role</th>
                </tr>
              </thead>
              <tbody>
                {HUBS.map((h) => (
                  <tr key={h.id}>
                    <td style={{ color: '#00d4ff', fontWeight: 700 }}>{h.code}</td>
                    <td>{h.name}</td>
                    <td style={{ color: '#94a3b8' }}>{h.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass glass-pad">
          <div className="section-heading">
            <Info size={15} /> Corridor Snapshot (Synthetic Data)
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Avg Demand</th>
                  <th>Peak</th>
                  <th>Avail Cap</th>
                </tr>
              </thead>
              <tbody>
                {routeStats.map((r) => (
                  <tr key={r.route}>
                    <td style={{ fontWeight: 600 }}>{r.route}</td>
                    <td>{r.avg_demand} t</td>
                    <td>{r.max_demand} t</td>
                    <td style={{ color: '#00d4ff', fontWeight: 700 }}>{r.available_capacity} t</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="banner-notice warn">
        <Info size={17} style={{ flexShrink: 0 }} />
        <span>
          Hub positions and animated vehicle motion use <strong>illustrative 3D coordinates</strong>{' '}
          for conceptual linehaul visualization. This view does <strong>not</strong> represent live
          GPS tracking or real-time telematics.
        </span>
      </div>
    </div>
  )
}

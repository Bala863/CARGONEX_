import { useEffect, useState } from 'react'
import { CheckCircle2, Truck, XCircle } from 'lucide-react'
import { api } from '../api'
import FleetShowcaseScene from '../components/FleetShowcaseScene'
import MetricCard from '../components/MetricCard'
import SceneErrorBoundary from '../components/SceneCanvas'

export default function FleetView({ overview }) {
  const [routeFilter, setRouteFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [fleetData, setFleetData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .fleet(routeFilter, typeFilter)
      .then((data) => {
        if (active) {
          setFleetData(data)
          setError('')
        }
      })
      .catch((err) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [routeFilter, typeFilter])

  const routes = ['All', ...(overview?.routes || [])]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div className="view-header">
        <div>
          <h1 className="view-title">
            3D FLEET <span>MANAGEMENT</span>
          </h1>
          <p className="view-sub">
            Visually distinct 3D leased (cyan) vs. spot (amber) linehaul trucks &amp; availability table
          </p>
        </div>
        <div className="badge-row">
          <span className="pill">Leased = Deep Navy &amp; Cyan</span>
          <span className="pill amber">Spot = Steel &amp; Amber</span>
        </div>
      </div>

      <div className="fleet-stage">
        <SceneErrorBoundary>
          <FleetShowcaseScene selectedType={typeFilter} />
        </SceneErrorBoundary>
        <div className="hud-float-top">
          <div className="hud-chip">Drag to rotate 3D fleet bay · Scroll to zoom</div>
        </div>
      </div>

      <div className="glass glass-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
        <div className="field-group" style={{ minWidth: 230 }}>
          <label className="field-label">Filter by Route</label>
          <select className="input-ctrl" value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)}>
            {routes.map((r) => (
              <option key={r} value={r}>
                {r === 'All' ? 'All Routes' : r}
              </option>
            ))}
          </select>
        </div>
        <div className="field-group" style={{ minWidth: 190 }}>
          <label className="field-label">Filter by Vehicle Type</label>
          <select className="input-ctrl" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="All">All Types</option>
            <option value="leased">Leased Vehicles</option>
            <option value="spot">Spot Vehicles</option>
          </select>
        </div>
      </div>

      {error && <div className="banner-notice error">{error}</div>}

      {fleetData && (
        <>
          <div className="kpi-grid">
            <MetricCard label="Matching Vehicles" value={fleetData.count} caption="After active filters" icon={Truck} />
            <MetricCard
              label="Available Now"
              value={fleetData.available_count}
              caption={`${fleetData.unavailable_count} unavailable`}
              icon={CheckCircle2}
            />
            <MetricCard
              label="Available Capacity"
              value={`${fleetData.available_capacity} t`}
              caption="Ready for dispatch"
              icon={Truck}
              highlight
            />
            <MetricCard
              label="Avg Cost / Trip"
              value={`₹ ${Number(fleetData.avg_cost_per_trip).toLocaleString('en-IN')}`}
              caption="Illustrative INR rate"
            />
          </div>

          <div className="glass glass-pad">
            <div className="section-heading">
              <Truck size={15} /> Fleet Inventory (`data/fleet_data.csv`)
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Vehicle ID</th>
                    <th>Type</th>
                    <th>Route</th>
                    <th>Capacity</th>
                    <th>Availability</th>
                    <th>Cost / Trip (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  {fleetData.vehicles.map((v) => (
                    <tr key={v.vehicle_id}>
                      <td style={{ fontWeight: 700, color: '#fff' }}>{v.vehicle_id}</td>
                      <td>
                        <span className={`pill ${v.vehicle_type === 'leased' ? '' : 'amber'}`}>
                          {v.vehicle_type.toUpperCase()}
                        </span>
                      </td>
                      <td>{v.route}</td>
                      <td>{v.capacity} t</td>
                      <td>
                        <span className={`pill ${v.availability === 'Available' ? 'emerald' : 'danger'}`}>
                          {v.availability === 'Available' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          {v.availability}
                        </span>
                      </td>
                      <td>₹ {Number(v.cost_per_trip).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: '0.75rem', fontSize: '0.76rem', color: '#94a3b8' }}>
              {fleetData.cost_assumption}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

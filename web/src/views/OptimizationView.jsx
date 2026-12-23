import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Cpu, SlidersHorizontal, Truck } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../api'
import MetricCard from '../components/MetricCard'

export default function OptimizationView({ overview, forecastResult, optResult, onOptimizeSuccess, onNavigate }) {
  const routes = overview?.routes || [
    'Hyderabad-Vijayawada',
    'Hyderabad-Visakhapatnam',
    'Vijayawada-Chennai',
  ]
  const [mode, setMode] = useState('ai')
  const [simRoute, setSimRoute] = useState(forecastResult?.route || routes[0])
  const [simDemand, setSimDemand] = useState('120')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const runOptimization = async (isSim) => {
    setLoading(true)
    setError('')
    try {
      const targetRoute = isSim ? simRoute : forecastResult.route
      const targetDemand = isSim ? Number(simDemand) : forecastResult.predicted_demand
      if (Number.isNaN(targetDemand) || targetDemand < 0) {
        throw new Error('Please enter a valid non-negative cargo demand value.')
      }
      const res = await api.optimize(targetRoute, targetDemand, isSim)
      onOptimizeSuccess(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const chartData = optResult
    ? optResult.feasible
      ? [
          { name: 'Cargo Demand', value: optResult.demand, color: '#3b82f6' },
          { name: 'Allocated Cap', value: optResult.total_capacity, color: '#00d4ff' },
          { name: 'Unused Cap', value: optResult.unused_capacity, color: '#64748b' },
        ]
      : [
          { name: 'Cargo Demand', value: optResult.demand, color: '#3b82f6' },
          { name: 'Available Cap', value: optResult.available_capacity, color: '#00d4ff' },
          { name: 'Shortage', value: optResult.shortage, color: '#ef4444' },
        ]
    : []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div className="view-header">
        <div>
          <h1 className="view-title">
            FLEET <span>OPTIMIZATION</span>
          </h1>
          <p className="view-sub">
            Google OR-Tools Binary Integer Linear Program minimizing applicable trip cost
          </p>
        </div>

        <div className="mode-tabs">
          <button
            type="button"
            className={`mode-tab ${mode === 'ai' ? 'active' : ''}`}
            onClick={() => setMode('ai')}
          >
            AI Forecast Mode
          </button>
          <button
            type="button"
            className={`mode-tab ${mode === 'sim' ? 'active' : ''}`}
            onClick={() => setMode('sim')}
          >
            What-If Simulation
          </button>
        </div>
      </div>

      {mode === 'ai' ? (
        <div className="glass glass-pad">
          {forecastResult ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="section-heading" style={{ marginBottom: '0.3rem' }}>
                  <Cpu size={15} /> Ready to Optimize AI Forecast
                </div>
                <div style={{ fontSize: '0.9rem', color: '#e2e8f0' }}>
                  Route: <strong style={{ color: '#00d4ff' }}>{forecastResult.route}</strong> · Date:{' '}
                  <strong>{forecastResult.date}</strong> · Predicted Demand:{' '}
                  <strong style={{ color: '#00d4ff' }}>{forecastResult.predicted_demand.toFixed(1)} t</strong>
                </div>
              </div>
              <button type="button" className="btn-primary" onClick={() => runOptimization(false)} disabled={loading}>
                <Cpu size={16} />
                {loading ? 'Solving OR-Tools...' : 'Optimize Fleet'}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#fde68d', fontSize: '0.88rem' }}>
                No AI forecast generated yet. Predict cargo demand first or switch to What-If Simulation.
              </span>
              <button type="button" className="btn-primary" onClick={() => onNavigate('forecast')}>
                Go to AI Forecasting
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="glass glass-pad" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="banner-notice warn">
            <SlidersHorizontal size={17} style={{ flexShrink: 0 }} />
            <span>
              <strong>MANUAL SIMULATION ONLY:</strong> Uses your manually entered cargo demand —{' '}
              <strong>not</strong> an AI-generated prediction. Try extreme demand (e.g.{' '}
              <code>250</code> t) to verify infeasible shortage handling.
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
            <div className="field-group" style={{ minWidth: 230, flex: 1 }}>
              <label className="field-label">Simulation Route</label>
              <select className="input-ctrl" value={simRoute} onChange={(e) => setSimRoute(e.target.value)}>
                {routes.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group" style={{ minWidth: 210 }}>
              <label className="field-label">Manual Demand (metric tons)</label>
              <input
                className="input-ctrl"
                type="number"
                min="0"
                step="5"
                value={simDemand}
                onChange={(e) => setSimDemand(e.target.value)}
              />
            </div>
            <button type="button" className="btn-primary" onClick={() => runOptimization(true)} disabled={loading}>
              <SlidersHorizontal size={15} />
              {loading ? 'Solving OR-Tools...' : 'Run Simulation'}
            </button>
          </div>
        </div>
      )}

      {error && <div className="banner-notice error">{error}</div>}

      {optResult && (
        <>
          <div className={`banner-notice ${optResult.feasible ? 'success' : 'error'}`}>
            {optResult.feasible ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            <span>
              <strong>[{optResult.status}]</strong> {optResult.message}{' '}
              <span style={{ opacity: 0.85 }}>({optResult.source_label})</span>
            </span>
          </div>

          <div className="kpi-grid">
            <MetricCard
              label="Total Capacity"
              value={`${optResult.total_capacity.toFixed(1)} t`}
              caption={`Available on route: ${optResult.available_capacity.toFixed(1)} t`}
              icon={Truck}
            />
            <MetricCard
              label="Unused Capacity"
              value={`${optResult.unused_capacity.toFixed(1)} t`}
              caption={
                optResult.feasible
                  ? `Utilization: ${optResult.utilization_pct}%`
                  : `Shortage: ${optResult.shortage.toFixed(1)} t`
              }
            />
            <MetricCard
              label="Estimated Trip Cost"
              value={`₹ ${Number(optResult.estimated_cost).toLocaleString('en-IN')}`}
              caption={`Leased: ₹ ${Number(optResult.leased_cost).toLocaleString('en-IN')} | Spot: ₹ ${Number(optResult.spot_cost).toLocaleString('en-IN')}`}
              highlight={optResult.feasible}
            />
            <MetricCard
              label="Demand Covered"
              value={optResult.demand_covered ? 'YES' : 'NO'}
              caption={`${optResult.leased_count} leased · ${optResult.spot_count} spot`}
            />
          </div>

          <div className="grid-2">
            <div className="glass glass-pad" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <div className="section-heading">Selected Leased Vehicles</div>
                {optResult.selected_leased.length > 0 ? (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Vehicle ID</th>
                          <th>Capacity</th>
                          <th>Cost / Trip</th>
                        </tr>
                      </thead>
                      <tbody>
                        {optResult.selected_leased.map((v) => (
                          <tr key={v.vehicle_id}>
                            <td style={{ color: '#00d4ff', fontWeight: 700 }}>{v.vehicle_id}</td>
                            <td>{v.capacity} t</td>
                            <td>₹ {Number(v.cost_per_trip).toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.84rem', color: '#94a3b8' }}>No leased vehicles selected.</div>
                )}
              </div>

              <div>
                <div className="section-heading">Selected Spot Vehicles</div>
                {optResult.selected_spot.length > 0 ? (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Vehicle ID</th>
                          <th>Capacity</th>
                          <th>Cost / Trip</th>
                        </tr>
                      </thead>
                      <tbody>
                        {optResult.selected_spot.map((v) => (
                          <tr key={v.vehicle_id}>
                            <td style={{ color: '#fcd34d', fontWeight: 700 }}>{v.vehicle_id}</td>
                            <td>{v.capacity} t</td>
                            <td>₹ {Number(v.cost_per_trip).toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.84rem', color: '#94a3b8' }}>No spot vehicles selected.</div>
                )}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{optResult.cost_assumption}</div>
            </div>

            <div className="glass glass-pad">
              <div className="section-heading">
                {optResult.feasible ? 'Capacity vs. Demand Coverage' : 'Capacity Shortage Analysis'}
              </div>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={chartData} margin={{ top: 16, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} unit=" t" />
                    <Tooltip
                      contentStyle={{
                        background: '#06142a',
                        border: '1px solid #00d4ff',
                        borderRadius: 10,
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="value" name="Metric Tons" radius={[8, 8, 0, 0]}>
                      {chartData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

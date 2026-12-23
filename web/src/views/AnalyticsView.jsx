import { useEffect, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../api'

const TOOLTIP_STYLE = {
  background: '#06142a',
  border: '1px solid #00d4ff',
  borderRadius: 10,
  color: '#fff',
}

export default function AnalyticsView({ optResult }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .analytics()
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [])

  if (error) return <div className="banner-notice error">{error}</div>
  if (!data) return <div className="banner-notice info">Loading analytics from Python API...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div className="view-header">
        <div>
          <h1 className="view-title">
            COMMAND <span>ANALYTICS</span>
          </h1>
          <p className="view-sub">
            Interactive charts for cargo demand, vehicle availability &amp; illustrative trip cost
          </p>
        </div>
        <span className="pill amber">Synthetic 2025 Dataset</span>
      </div>

      <div className="glass glass-pad">
        <div className="section-heading">
          <BarChart3 size={15} /> Monthly Average Cargo Demand by Route
        </div>
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={data.monthly_demand} margin={{ top: 12, right: 18, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} unit=" t" />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend />
              <Line type="monotone" dataKey="Hyderabad-Vijayawada" stroke="#00d4ff" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Hyderabad-Visakhapatnam" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Vijayawada-Chennai" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid-2">
        <div className="glass glass-pad">
          <div className="section-heading">Route Demand Comparison (Avg vs Peak)</div>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer>
              <BarChart data={data.route_comparison} margin={{ top: 10, right: 14, left: 0, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="route" stroke="#94a3b8" fontSize={11} interval={0} angle={-8} textAnchor="end" />
                <YAxis stroke="#94a3b8" fontSize={12} unit=" t" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Bar dataKey="avg" name="Average (t)" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="peak" name="Peak (t)" fill="#00d4ff" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass glass-pad">
          <div className="section-heading">Leased vs. Spot Vehicle Availability</div>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer>
              <BarChart data={data.fleet_availability} margin={{ top: 10, right: 14, left: 0, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="route" stroke="#94a3b8" fontSize={11} interval={0} angle={-8} textAnchor="end" />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Bar dataKey="leased_available" stackId="a" name="Leased Avail" fill="#00d4ff" />
                <Bar dataKey="leased_unavailable" stackId="a" name="Leased Unavail" fill="#334155" />
                <Bar dataKey="spot_available" stackId="b" name="Spot Avail" fill="#f59e0b" />
                <Bar dataKey="spot_unavailable" stackId="b" name="Spot Unavail" fill="#64748b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="glass glass-pad">
          <div className="section-heading">Avg Cost per Trip (Leased vs Spot, INR)</div>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={data.fleet_availability} margin={{ top: 10, right: 14, left: 8, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="route" stroke="#94a3b8" fontSize={11} interval={0} angle={-8} textAnchor="end" />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Bar dataKey="leased_avg_cost" name="Leased Avg (INR)" fill="#00d4ff" radius={[6, 6, 0, 0]} />
                <Bar dataKey="spot_avg_cost" name="Spot Avg (INR)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass glass-pad">
          <div className="section-heading">Latest Plan Utilization Snapshot</div>
          {optResult ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', paddingTop: '0.5rem' }}>
              <div className={`banner-notice ${optResult.feasible ? 'success' : 'error'}`}>
                {optResult.route} · {optResult.status} ({optResult.source_label})
              </div>
              <div className="grid-2">
                <div className="kpi-card">
                  <div className="kpi-label">Utilization</div>
                  <div className="kpi-value" style={{ color: '#00d4ff' }}>{optResult.utilization_pct}%</div>
                  <div className="kpi-caption">
                    {optResult.demand} t / {optResult.total_capacity} t
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Trip Cost</div>
                  <div className="kpi-value">₹ {Number(optResult.estimated_cost).toLocaleString('en-IN')}</div>
                  <div className="kpi-caption">
                    {optResult.leased_count} leased · {optResult.spot_count} spot
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="banner-notice info" style={{ marginTop: '0.5rem' }}>
              Run <strong>AI Forecasting</strong> → <strong>Fleet Optimization</strong> to display live
              utilization and cost breakdown for your selected route.
            </div>
          )}
        </div>
      </div>

      <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
        {data.data_notice} {data.cost_assumption}
      </div>
    </div>
  )
}

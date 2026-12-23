import { useState } from 'react'
import { ArrowRight, BrainCircuit, Calendar, Sparkles } from 'lucide-react'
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

export default function ForecastingView({ overview, forecastResult, onForecastSuccess, onNavigate }) {
  const routes = overview?.routes || [
    'Hyderabad-Vijayawada',
    'Hyderabad-Visakhapatnam',
    'Vijayawada-Chennai',
  ]
  const [route, setRoute] = useState(forecastResult?.route || routes[0])
  const [date, setDate] = useState(forecastResult?.date || '2026-01-15')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handlePredict = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.forecast(route, date)
      onForecastSuccess(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div className="view-header">
        <div>
          <h1 className="view-title">
            AI DEMAND <span>FORECASTING</span>
          </h1>
          <p className="view-sub">
            Live predictions from the trained Scikit-learn RandomForestRegressor pipeline (`models/demand_model.joblib`)
          </p>
        </div>
        <span className="pill">No Hardcoded Predictions</span>
      </div>

      <div className="glass glass-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
        <div className="field-group" style={{ minWidth: 240, flex: 1 }}>
          <label className="field-label">Transportation Route</label>
          <select className="input-ctrl" value={route} onChange={(e) => setRoute(e.target.value)}>
            {routes.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="field-group" style={{ minWidth: 200 }}>
          <label className="field-label">Future Date</label>
          <input className="input-ctrl" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button type="button" className="btn-primary" onClick={handlePredict} disabled={loading}>
          <Sparkles size={16} />
          {loading ? 'Running Model...' : 'Predict Demand'}
        </button>
      </div>

      {error && <div className="banner-notice error">{error}</div>}

      {forecastResult ? (
        <>
          <div className="kpi-grid">
            <MetricCard
              label="Predicted Demand"
              value={`${forecastResult.predicted_demand.toFixed(1)} t`}
              caption={`${forecastResult.route}`}
              icon={BrainCircuit}
              highlight
            />
            <MetricCard
              label="Forecast Date"
              value={forecastResult.date}
              caption={forecastResult.day_of_week}
              icon={Calendar}
            />
            <MetricCard
              label="Route Historical Avg"
              value={`${forecastResult.route_historical_avg} t`}
              caption="Synthetic 2025 average"
            />
            <MetricCard
              label="Route Historical Peak"
              value={`${forecastResult.route_historical_peak} t`}
              caption="Synthetic 2025 peak"
            />
          </div>

          <div className="banner-notice success" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <span>
              Prediction loaded from <strong>{forecastResult.model}</strong>. Ready to pass into
              the Google OR-Tools optimizer.
            </span>
            <button type="button" className="btn-primary" onClick={() => onNavigate('optimize')}>
              Send to OR-Tools Optimizer
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="glass glass-pad">
            <div className="section-heading">
              <BrainCircuit size={15} /> 7-Day Model Forecast Outlook ({forecastResult.route})
            </div>
            <div style={{ width: '100%', height: 310 }}>
              <ResponsiveContainer>
                <BarChart data={forecastResult.outlook_7d} margin={{ top: 16, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} unit=" t" />
                  <Tooltip
                    contentStyle={{
                      background: '#06142a',
                      border: '1px solid #00d4ff',
                      borderRadius: 10,
                      color: '#fff',
                    }}
                  />
                  <Bar dataKey="predicted_demand" name="Predicted Demand (t)" radius={[8, 8, 0, 0]}>
                    {forecastResult.outlook_7d.map((entry, idx) => (
                      <Cell key={entry.date} fill={idx === 0 ? '#00d4ff' : '#2563eb'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ marginTop: '0.65rem', fontSize: '0.76rem', color: '#94a3b8' }}>
              {forecastResult.data_notice}
            </div>
          </div>
        </>
      ) : (
        <div className="banner-notice info">
          Select a route and future date above, then click <strong>Predict Demand</strong> to run
          the live Scikit-learn pipeline via the FastAPI backend.
        </div>
      )}
    </div>
  )
}

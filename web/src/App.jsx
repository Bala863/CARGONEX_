import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { api } from './api'
import Sidebar from './components/Sidebar'
import AnalyticsView from './views/AnalyticsView'
import FleetView from './views/FleetView'
import ForecastingView from './views/ForecastingView'
import HomeView from './views/HomeView'
import NetworkView from './views/NetworkView'
import OptimizationView from './views/OptimizationView'

export default function App() {
  const [activeView, setActiveView] = useState('home')
  const [health, setHealth] = useState(null)
  const [overview, setOverview] = useState(null)
  const [apiError, setApiError] = useState('')
  const [forecastResult, setForecastResult] = useState(null)
  const [optResult, setOptResult] = useState(null)

  useEffect(() => {
    let active = true
    Promise.all([api.health(), api.overview()])
      .then(([h, o]) => {
        if (!active) return
        setHealth(h)
        setOverview(o)
        setApiError('')
      })
      .catch((err) => {
        if (!active) return
        setHealth({ ok: false })
        setApiError(
          `Cannot reach CARGONEX FastAPI backend (${err.message}). Start it with: .\\.venv\\Scripts\\python.exe -m uvicorn api:app --port 8000`
        )
      })
    return () => {
      active = false
    }
  }, [])

  const handleForecastSuccess = (data) => {
    setForecastResult(data)
    setOptResult(null)
  }

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} onSelect={setActiveView} health={health} />

      <main className="main-content">
        {apiError && (
          <div className="banner-notice error">
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span>{apiError}</span>
          </div>
        )}

        {activeView === 'home' && <HomeView overview={overview} onNavigate={setActiveView} />}
        {activeView === 'network' && <NetworkView overview={overview} />}
        {activeView === 'fleet' && <FleetView overview={overview} />}
        {activeView === 'forecast' && (
          <ForecastingView
            overview={overview}
            forecastResult={forecastResult}
            onForecastSuccess={handleForecastSuccess}
            onNavigate={setActiveView}
          />
        )}
        {activeView === 'optimize' && (
          <OptimizationView
            overview={overview}
            forecastResult={forecastResult}
            optResult={optResult}
            onOptimizeSuccess={setOptResult}
            onNavigate={setActiveView}
          />
        )}
        {activeView === 'analytics' && <AnalyticsView optResult={optResult} />}
      </main>
    </div>
  )
}

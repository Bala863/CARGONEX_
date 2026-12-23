const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ''
).replace(/\/$/, '')
async function request(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || `Backend returned HTTP ${res.status}`)
  }
  return data
}

export const api = {
  health: () => request('/api/health'),
  routes: () => request('/api/routes'),
  overview: () => request('/api/overview'),
  workspaceDefaults: () => request('/api/workspace-defaults'),
  fleet: ({ route = 'All', vehicleType = 'All', availability = 'All' } = {}) => {
    const params = new URLSearchParams()
    if (route && route !== 'All') params.set('route', route)
    if (vehicleType && vehicleType !== 'All') params.set('vehicle_type', vehicleType)
    if (availability && availability !== 'All') params.set('availability', availability)
    return request(`/api/fleet?${params.toString()}`)
  },
  predict: (route, date) =>
    request('/api/predict', {
      method: 'POST',
      body: JSON.stringify({ route, date }),
    }),
  optimize: (route, demand, isSimulation = false) =>
    request('/api/optimize', {
      method: 'POST',
      body: JSON.stringify({ route, demand: Number(demand), is_simulation: isSimulation }),
    }),
  workspaceOptimize: (payload) =>
    request('/api/workspace-optimize', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  simulation: (payload) =>
    request('/api/simulation', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  analytics: () => request('/api/analytics'),
}

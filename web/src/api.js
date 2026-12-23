async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || `API request failed (${res.status})`)
  }
  return data
}

export const api = {
  health: () => request('/api/health'),
  overview: () => request('/api/overview'),
  fleet: (route = 'All', vehicleType = 'All') => {
    const params = new URLSearchParams()
    if (route && route !== 'All') params.set('route', route)
    if (vehicleType && vehicleType !== 'All') params.set('vehicle_type', vehicleType)
    return request(`/api/fleet?${params.toString()}`)
  },
  forecast: (route, date) =>
    request('/api/forecast', {
      method: 'POST',
      body: JSON.stringify({ route, date }),
    }),
  optimize: (route, demand, isSimulation = false) =>
    request('/api/optimize', {
      method: 'POST',
      body: JSON.stringify({ route, demand: Number(demand), is_simulation: isSimulation }),
    }),
  analytics: () => request('/api/analytics'),
}

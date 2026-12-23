// Conceptual 3D coordinates for visualization ONLY — NOT live GPS tracking.
export const FALLBACK_HUBS = [
  { id: 'Hyderabad', code: 'HYD', role: 'Primary Inland Hub', position: [-5.6, 0, -2.5], color: '#00E5FF' },
  { id: 'Vijayawada', code: 'VJA', role: 'Central Interchange Hub', position: [0.4, 0, 0.3], color: '#A855F7' },
  { id: 'Visakhapatnam', code: 'VTZ', role: 'East Coast Port Hub', position: [6.4, 0, -3.4], color: '#FF4ECD' },
  { id: 'Chennai', code: 'MAA', role: 'Southern Distribution Hub', position: [1.8, 0, 5.4], color: '#B6FF5C' },
]

export const HUB_COLORS = {
  Hyderabad: '#00E5FF',
  Vijayawada: '#A855F7',
  Visakhapatnam: '#FF4ECD',
  Chennai: '#B6FF5C',
}

export const CORRIDOR_STYLE = {
  'Hyderabad-Vijayawada': { color: '#00E5FF', arcHeight: 1.7 },
  'Hyderabad-Visakhapatnam': { color: '#A855F7', arcHeight: 3.1 },
  'Vijayawada-Chennai': { color: '#FF4ECD', arcHeight: 2.3 },
}

export const FALLBACK_ROUTES = [
  {
    route: 'Hyderabad-Vijayawada',
    origin: 'Hyderabad',
    destination: 'Vijayawada',
    approx_km: 275,
  },
  {
    route: 'Hyderabad-Visakhapatnam',
    origin: 'Hyderabad',
    destination: 'Visakhapatnam',
    approx_km: 620,
  },
  {
    route: 'Vijayawada-Chennai',
    origin: 'Vijayawada',
    destination: 'Chennai',
    approx_km: 450,
  },
]

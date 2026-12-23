// Illustrative 3D coordinates for conceptual transportation visualization.
// NOT live GPS tracking or surveyed map projections.

export const HUBS = [
  {
    id: 'Hyderabad',
    name: 'Hyderabad',
    code: 'HYD',
    role: 'Primary Inland Hub',
    position: [-5.2, 0, -2.6],
    color: '#00d4ff',
  },
  {
    id: 'Vijayawada',
    name: 'Vijayawada',
    code: 'VJA',
    role: 'Central Interchange Hub',
    position: [0.4, 0, 0.2],
    color: '#38bdf8',
  },
  {
    id: 'Visakhapatnam',
    name: 'Visakhapatnam',
    code: 'VTZ',
    role: 'East Coast Port Hub',
    position: [6.4, 0, -3.5],
    color: '#22d3ee',
  },
  {
    id: 'Chennai',
    name: 'Chennai',
    code: 'MAA',
    role: 'Southern Distribution Hub',
    position: [1.6, 0, 5.2],
    color: '#3b82f6',
  },
]

export const CORRIDORS = [
  {
    route: 'Hyderabad-Vijayawada',
    from: 'Hyderabad',
    to: 'Vijayawada',
    approxDistanceKm: 275,
    color: '#00d4ff',
    arcHeight: 1.5,
  },
  {
    route: 'Hyderabad-Visakhapatnam',
    from: 'Hyderabad',
    to: 'Visakhapatnam',
    approxDistanceKm: 620,
    color: '#3b82f6',
    arcHeight: 2.8,
  },
  {
    route: 'Vijayawada-Chennai',
    from: 'Vijayawada',
    to: 'Chennai',
    approxDistanceKm: 450,
    color: '#22d3ee',
    arcHeight: 2.1,
  },
]

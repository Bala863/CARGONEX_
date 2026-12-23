import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, OrbitControls, Html, RoundedBox } from '@react-three/drei'
import { motion } from 'framer-motion'
import * as THREE from 'three'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  Cpu,
  Database,
  DollarSign,
  Gauge,
  Globe2,
  Info,
  LayoutDashboard,
  Play,
  Route,
  SlidersHorizontal,
  Truck,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from './api'
import Navigation from './components/Navigation'
import SceneWrapper from './components/SceneWrapper'

const ROUTES = [
  'Hyderabad-Vijayawada',
  'Hyderabad-Visakhapatnam',
  'Vijayawada-Chennai',
]

function TruckModel({ position = [0, 0, 0], color = '#00E5FF', scale = 1, animated = false }) {
  const truck = useRef()
  const spinPivots = useRef([])
  const steerPivots = useRef([])
  const speed = useRef(0)
  const displacement = useRef(0)
  const previousCycle = useRef(0)
  const wheelAngle = useRef(0)
  const wheelRadius = 0.43

  useFrame((state, delta) => {
    if (!truck.current) return

    if (!animated) {
      return
    }

    const cycleLength = 18
    const cycleTime = state.clock.elapsedTime % cycleLength
    if (cycleTime < previousCycle.current) {
      displacement.current = 0
      wheelAngle.current = 0
      speed.current = 0
    }
    previousCycle.current = cycleTime

    let targetSpeed = 0
    if (cycleTime >= 2 && cycleTime < 5) {
      targetSpeed = 0.35 * ((cycleTime - 2) / 3)
    } else if (cycleTime >= 5 && cycleTime < 11) {
      targetSpeed = 0.35
    } else if (cycleTime >= 11 && cycleTime < 14) {
      targetSpeed = 0.35 * (1 - (cycleTime - 11) / 3)
    } else if (cycleTime >= 14 && cycleTime < 16) {
      targetSpeed = -0.18 * ((cycleTime - 14) / 2)
    } else if (cycleTime >= 16 && cycleTime < 18) {
      targetSpeed = -0.18 * (1 - (cycleTime - 16) / 2)
    }

    const response = 1 - Math.exp(-delta * 3.2)
    speed.current = THREE.MathUtils.lerp(speed.current, targetSpeed, response)
    const distanceDelta = speed.current * delta
    displacement.current += distanceDelta
    truck.current.position.x = position[0] + THREE.MathUtils.clamp(displacement.current * 0.32, -0.42, 0.78)
    truck.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.8) * 0.012

    wheelAngle.current += distanceDelta / wheelRadius
    spinPivots.current.forEach((pivot) => {
      if (pivot) pivot.rotation.y = wheelAngle.current
    })

    steerPivots.current.forEach((pivot) => {
      if (pivot) pivot.rotation.y = cycleTime >= 5 && cycleTime < 11 ? 0.055 * Math.sin(cycleTime * 0.7) : 0
    })
  })
  const wheelPositions = [[-2.05, 0.38, 0.86], [2.02, 0.38, 0.86], [-2.05, 0.38, -0.86], [2.02, 0.38, -0.86]]
  const frontWheelIndices = new Set([1, 3])
  return (
    <group ref={truck} position={position} scale={scale} rotation={[0, -0.16, 0]}>
      {/* aerodynamic cargo container */}
      <mesh position={[0.05, 1.18, 0]} castShadow>
        <boxGeometry args={[3.95, 2.12, 1.82]} />
        <meshPhysicalMaterial color="#E8EDF7" metalness={0.48} roughness={0.28} clearcoat={0.72} clearcoatRoughness={0.16} />
      </mesh>
      <mesh position={[0.05, 1.18, 0.921]} castShadow>
        <boxGeometry args={[3.72, 1.86, 0.025]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.34} />
      </mesh>
      {[-1.15, 0, 1.15].map((x) => (
        <mesh key={x} position={[x, 1.18, 0.94]}>
          <boxGeometry args={[0.025, 1.82, 0.018]} />
          <meshStandardMaterial color="#8895AA" metalness={0.75} roughness={0.22} />
        </mesh>
      ))}
      {/* cabin */}
      <mesh position={[2.35, 1.05, 0]} castShadow>
        <boxGeometry args={[1.25, 1.72, 1.76]} />
        <meshPhysicalMaterial color="#151B2D" metalness={0.72} roughness={0.24} clearcoat={0.75} />
      </mesh>
      <mesh position={[2.78, 1.32, 0]} rotation={[0, 0, -0.08]} castShadow>
        <boxGeometry args={[0.38, 0.95, 1.58]} />
        <meshPhysicalMaterial color="#18223A" metalness={0.7} roughness={0.22} clearcoat={0.85} />
      </mesh>
      <mesh position={[2.99, 1.33, 0]}>
        <boxGeometry args={[0.018, 0.58, 1.28]} />
        <meshPhysicalMaterial color="#62CFFF" emissive="#177FA8" emissiveIntensity={0.12} transmission={0.28} transparent opacity={0.78} roughness={0.12} />
      </mesh>
      {[-0.78, 0.78].map((z) => (
        <mesh key={z} position={[2.57, 1.35, z]}>
          <boxGeometry args={[0.48, 0.58, 0.025]} />
          <meshPhysicalMaterial color="#65D7FF" emissive="#155C78" emissiveIntensity={0.1} transmission={0.2} transparent opacity={0.76} />
        </mesh>
      ))}
      {/* grille, bumper and lights */}
      <mesh position={[3.03, 0.64, 0]}>
        <boxGeometry args={[0.12, 0.42, 1.48]} />
        <meshStandardMaterial color="#080A10" metalness={0.95} roughness={0.18} />
      </mesh>
      {[-0.48, 0, 0.48].map((z) => (
        <mesh key={z} position={[3.1, 0.64, z]}>
          <boxGeometry args={[0.02, 0.28, 0.08]} />
          <meshStandardMaterial color="#596276" metalness={0.85} />
        </mesh>
      ))}
      <mesh position={[3.05, 0.27, 0]}>
        <boxGeometry args={[0.18, 0.18, 1.72]} />
        <meshStandardMaterial color="#2C3344" metalness={0.85} roughness={0.22} />
      </mesh>
      {[-0.63, 0.63].map((z) => (
        <group key={z}>
          <mesh position={[3.11, 1.02, z]}>
            <boxGeometry args={[0.035, 0.22, 0.32]} />
            <meshStandardMaterial color="#F4FFFF" emissive="#DFFFFF" emissiveIntensity={2.8} />
          </mesh>
          <pointLight position={[3.35, 1.02, z]} color="#DFFFFF" intensity={1.7} distance={5} />
        </group>
      ))}
      {[-0.58, 0.58].map((z) => (
        <mesh key={z} position={[-1.94, 0.96, z]}>
          <boxGeometry args={[0.035, 0.18, 0.28]} />
          <meshStandardMaterial color="#FF3158" emissive="#FF3158" emissiveIntensity={2.4} />
        </mesh>
      ))}
      {/* mirrors */}
      {[-0.98, 0.98].map((z) => (
        <group key={z}>
          <mesh position={[2.52, 1.62, z * 0.99]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.28, 8]} />
            <meshStandardMaterial color="#252D40" metalness={0.8} />
          </mesh>
          <mesh position={[2.52, 1.62, z * 1.14]}>
            <boxGeometry args={[0.18, 0.22, 0.06]} />
            <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.18} />
          </mesh>
        </group>
      ))}
      {/* wheels and visible rims */}
      {wheelPositions.map((p, i) => (
        <group
          key={i}
          position={p}
          ref={frontWheelIndices.has(i) ? (node) => { steerPivots.current[i] = node } : undefined}
        >
          <group rotation={[Math.PI / 2, 0, 0]}>
            <group ref={(node) => { spinPivots.current[i] = node }}>
              <mesh castShadow>
                <cylinderGeometry args={[wheelRadius, wheelRadius, 0.22, 28]} />
                <meshStandardMaterial color="#090A10" roughness={0.72} />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.23, 0.23, 0.04, 18]} />
                <meshStandardMaterial color="#AAB4C5" metalness={0.92} roughness={0.16} />
              </mesh>
              {[0, 1, 2, 3, 4].map((n) => (
                <mesh key={n} position={[Math.cos(n * 1.256) * 0.12, 0.145, Math.sin(n * 1.256) * 0.12]} rotation={[Math.PI / 2, 0, n * 1.256]}>
                  <boxGeometry args={[0.035, 0.035, 0.19]} />
                  <meshStandardMaterial color="#4C5669" metalness={0.9} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      ))}
      <pointLight position={[3.1, 1.05, 0]} color={color} intensity={1.5} distance={4} />
    </group>
  )
}

function DetailedSemiTruck({ position = [0, 0, 0], scale = 1, progress = 0 }) {
  const vehicle = useRef()
  const wheelSpin = useRef([])
  const wheelAngle = useRef(0)
  const wheelRadius = 0.56
  const previousZ = useRef(position[2])

  useFrame((state) => {
    if (!vehicle.current) return
    const cycle = state.clock.elapsedTime % 12
    const targetZ = position[2] + (cycle < 2 ? 0 : (cycle < 8 ? Math.sin((cycle - 2) * 0.52) * 0.35 : -0.32))
    vehicle.current.position.z = THREE.MathUtils.lerp(previousZ.current, targetZ, 0.16)
    const appliedDelta = vehicle.current.position.z - previousZ.current
    wheelAngle.current += appliedDelta / wheelRadius
    wheelSpin.current.forEach((pivot) => {
      if (pivot) pivot.rotation.z = wheelAngle.current
    })
    previousZ.current = vehicle.current.position.z
  })

  const wheelPositions = [
    [3.05, 0.58, 1.13], [3.05, 0.58, -1.13],
    [-0.25, 0.58, 1.13], [-0.25, 0.58, -1.13],
    [-2.65, 0.58, 1.13], [-2.65, 0.58, -1.13],
  ]

  return (
    <group ref={vehicle} position={position} scale={scale} rotation={[0, -0.12, 0]}>
      {/* 53-foot-style aerodynamic trailer */}
      <RoundedBox args={[7.4, 2.65, 2.32]} radius={0.12} smoothness={4} position={[-1.45, 2.15, 0]} castShadow>
        <meshPhysicalMaterial color="#DCE3EA" metalness={0.28} roughness={0.26} clearcoat={0.65} clearcoatRoughness={0.18} />
      </RoundedBox>
      <mesh position={[-5.12, 2.15, 0]}>
        <boxGeometry args={[0.06, 2.48, 2.18]} />
        <meshStandardMaterial color="#BAC5D2" metalness={0.65} roughness={0.25} />
      </mesh>
      {[-2.8, -1.45, -0.1, 1.25].map((x) => (
        <mesh key={x} position={[x, 2.15, 1.175]}>
          <boxGeometry args={[0.035, 2.32, 0.025]} />
          <meshStandardMaterial color="#929DAA" metalness={0.72} roughness={0.24} />
        </mesh>
      ))}
      <mesh position={[2.15, 2.15, 0]} rotation={[0, 0, -0.04]}>
        <boxGeometry args={[0.15, 2.5, 2.22]} />
        <meshStandardMaterial color="#9FAAB7" metalness={0.68} roughness={0.22} />
      </mesh>

      {/* tractor chassis and fifth-wheel */}
      <mesh position={[3.15, 0.72, 0]} castShadow>
        <boxGeometry args={[3.05, 0.38, 2.12]} />
        <meshStandardMaterial color="#111827" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[2.18, 0.92, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 2.1, 24]} />
        <meshStandardMaterial color="#354052" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* aerodynamic sleeper cab */}
      <RoundedBox args={[2.18, 2.55, 2.12]} radius={0.22} smoothness={5} position={[3.86, 2.15, 0]} castShadow>
        <meshPhysicalMaterial color="#17344A" metalness={0.82} roughness={0.18} clearcoat={0.92} clearcoatRoughness={0.12} />
      </RoundedBox>
      <mesh position={[4.82, 2.28, 0]} rotation={[0, 0, -0.17]} castShadow>
        <boxGeometry args={[0.8, 1.95, 2.02]} />
        <meshPhysicalMaterial color="#1A4058" metalness={0.76} roughness={0.18} clearcoat={0.9} />
      </mesh>
      <mesh position={[5.18, 2.38, 0]}>
        <boxGeometry args={[0.025, 0.86, 1.58]} />
        <meshPhysicalMaterial color="#76C9E8" emissive="#174B63" emissiveIntensity={0.18} transparent opacity={0.82} roughness={0.1} />
      </mesh>
      {[-0.84, 0.84].map((z) => (
        <mesh key={z} position={[4.8, 2.31, z]}>
          <boxGeometry args={[0.52, 0.72, 0.025]} />
          <meshPhysicalMaterial color="#68BDD9" emissive="#174B63" emissiveIntensity={0.12} transparent opacity={0.78} roughness={0.12} />
        </mesh>
      ))}

      {/* grille, bumper and signature lights */}
      <mesh position={[5.24, 1.12, 0]}>
        <boxGeometry args={[0.14, 0.72, 1.72]} />
        <meshStandardMaterial color="#090C12" metalness={0.95} roughness={0.16} />
      </mesh>
      {[-0.62, -0.31, 0, 0.31, 0.62].map((z) => (
        <mesh key={z} position={[5.32, 1.12, z]}>
          <boxGeometry args={[0.025, 0.48, 0.055]} />
          <meshStandardMaterial color="#596676" metalness={0.9} roughness={0.16} />
        </mesh>
      ))}
      <mesh position={[5.28, 0.62, 0]}>
        <boxGeometry args={[0.22, 0.18, 2.12]} />
        <meshStandardMaterial color="#C0CBD8" metalness={0.88} roughness={0.2} />
      </mesh>
      {[-0.72, 0.72].map((z) => (
        <group key={z}>
          <mesh position={[5.37, 1.55, z]}>
            <boxGeometry args={[0.035, 0.25, 0.38]} />
            <meshStandardMaterial color="#F5FFFF" emissive="#FFF1C4" emissiveIntensity={4.5} />
          </mesh>
          <pointLight position={[5.55, 1.55, z]} color="#FFF1C4" intensity={2.8} distance={7} />
        </group>
      ))}

      {/* mirrors and exhaust */}
      {[-1.06, 1.06].map((z) => (
        <group key={z}>
          <mesh position={[4.72, 2.85, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.38, 8]} />
            <meshStandardMaterial color="#283244" metalness={0.85} />
          </mesh>
          <RoundedBox args={[0.22, 0.42, 0.08]} radius={0.025} smoothness={3} position={[4.72, 2.82, z * 1.13]}>
            <meshStandardMaterial color="#111827" metalness={0.74} roughness={0.18} />
          </RoundedBox>
        </group>
      ))}
      <mesh position={[2.78, 3.0, 0.98]} rotation={[0, 0, 0.08]}>
        <cylinderGeometry args={[0.07, 0.07, 2.1, 12]} />
        <meshStandardMaterial color="#7C8797" metalness={0.92} roughness={0.16} />
      </mesh>

      {/* independently pivoted wheels */}
      {wheelPositions.map((position, i) => (
        <group key={i} position={position}>
          <group ref={(node) => { wheelSpin.current[i] = node }}>
            <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[wheelRadius, wheelRadius, 0.34, 32]} />
              <meshStandardMaterial color="#090A0D" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.31, 0.31, 0.04, 24]} />
              <meshStandardMaterial color="#ADB8C7" metalness={0.92} roughness={0.14} />
            </mesh>
            <mesh position={[0, 0, 0.205]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.045, 18]} />
              <meshStandardMaterial color="#3D4657" metalness={0.9} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0, -0.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.31, 0.31, 0.04, 24]} />
              <meshStandardMaterial color="#ADB8C7" metalness={0.92} roughness={0.14} />
            </mesh>
            <mesh position={[0, 0, -0.205]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.045, 18]} />
              <meshStandardMaterial color="#3D4657" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>
        </group>
      ))}
      {[-0.72, 0.72].map((z) => (
        <mesh key={z} position={[-5.16, 1.2, z]}>
          <boxGeometry args={[0.03, 0.22, 0.32]} />
          <meshStandardMaterial color="#FF3D63" emissive="#FF1849" emissiveIntensity={3.2} />
        </mesh>
      ))}
    </group>
  )
}

function Warehouse({ position, color = '#A855F7' }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[2.2, 1.4, 1.35]} />
        <meshStandardMaterial color="#11162A" metalness={0.55} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.48, 0]} castShadow>
        <boxGeometry args={[2.45, 0.12, 1.55]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.48, 0.69]}>
        <boxGeometry args={[0.75, 0.9, 0.04]} />
        <meshStandardMaterial color="#05070f" />
      </mesh>
    </group>
  )
}

function MovingVehicle({ route = 0 }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = (clock.elapsedTime * 0.12 + route * 0.31) % 1
    ref.current.position.x = -5 + t * 10
    ref.current.position.z = route * 1.45 - 2.2 + Math.sin(t * Math.PI) * 0.45
  })
  return (
    <group ref={ref}>
      <TruckModel scale={0.38} color={route === 1 ? '#FF4ECD' : '#00E5FF'} />
    </group>
  )
}

function Particles() {
  const points = useRef()
  const positions = useMemo(() => {
    const values = new Float32Array(90 * 3)
    for (let i = 0; i < 90; i++) {
      values[i * 3] = (Math.random() - 0.5) * 18
      values[i * 3 + 1] = Math.random() * 6
      values[i * 3 + 2] = (Math.random() - 0.5) * 12
    }
    return values
  }, [])
  useFrame((state) => {
    if (points.current) points.current.rotation.y = state.clock.elapsedTime * 0.012
  })
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#00E5FF" size={0.025} transparent opacity={0.58} sizeAttenuation />
    </points>
  )
}

function RoadTrail({ z, color, offset = 0 }) {
  const ref = useRef()
  useFrame((state) => {
    if (ref.current) ref.current.position.x = ((state.clock.elapsedTime * 1.45 + offset) % 14) - 7
  })
  return (
    <group>
      <mesh position={[0, 0.025, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 0.045]} />
        <meshBasicMaterial color={color} transparent opacity={0.72} />
      </mesh>
      <mesh ref={ref} position={[0, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.15, 0.09]} />
        <meshBasicMaterial color="#F5F7FF" transparent opacity={0.9} />
      </mesh>
    </group>
  )
}

function Streetlight({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.25, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.055, 2.5, 10]} />
        <meshStandardMaterial color="#596276" metalness={0.8} />
      </mesh>
      <mesh position={[0.38, 2.48, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 0.76, 8]} />
        <meshStandardMaterial color="#596276" metalness={0.8} />
      </mesh>
      <mesh position={[0.72, 2.43, 0]}>
        <boxGeometry args={[0.32, 0.08, 0.16]} />
        <meshStandardMaterial color="#DFFFFF" emissive="#00E5FF" emissiveIntensity={2.2} />
      </mesh>
    </group>
  )
}

function WarehouseComplex() {
  return (
    <group position={[-4.8, 0, -3.8]}>
      <mesh position={[0, 1.45, 0]} castShadow>
        <boxGeometry args={[5.2, 2.9, 2.2]} />
        <meshPhysicalMaterial color="#14182B" metalness={0.58} roughness={0.32} clearcoat={0.28} />
      </mesh>
      <mesh position={[0, 3.0, 0]} castShadow>
        <boxGeometry args={[5.55, 0.12, 2.55]} />
        <meshStandardMaterial color="#A855F7" emissive="#A855F7" emissiveIntensity={0.48} />
      </mesh>
      {[-1.55, 0, 1.55].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.75, 1.12]}>
            <boxGeometry args={[0.92, 1.5, 0.05]} />
            <meshStandardMaterial color="#05070F" metalness={0.45} />
          </mesh>
          <mesh position={[x, 1.58, 1.14]}>
            <boxGeometry args={[1.05, 0.08, 0.08]} />
            <meshStandardMaterial color="#00E5FF" emissive="#00E5FF" emissiveIntensity={1.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function CitySkyline() {
  const buildings = [[5.8, 1.8, -5.5, 1.6, 3.6], [7.2, 2.7, -6.2, 1.2, 5.4], [8.7, 2.1, -5.8, 1.8, 4.2], [4.3, 1.2, -6.4, 1.1, 2.4]]
  return (
    <group>
      {buildings.map(([x, h, z, w, height], i) => (
        <mesh key={i} position={[x, height / 2, z]} castShadow>
          <boxGeometry args={[w, height, 1.1]} />
          <meshStandardMaterial color="#11162A" metalness={0.62} roughness={0.38} emissive={i % 2 ? '#21154A' : '#0A3550'} emissiveIntensity={0.18} />
        </mesh>
      ))}
    </group>
  )
}

function HeroCamera({ progress }) {
  useFrame((state) => {
    const target = new THREE.Vector3(
      THREE.MathUtils.lerp(8.4, 6.8, progress),
      THREE.MathUtils.lerp(5.2, 3.8, progress),
      THREE.MathUtils.lerp(10.8, 8.2, progress)
    )
    state.camera.position.lerp(target, 0.035)
    state.camera.lookAt(1.8 - progress * 1.2, 1.35, 0.6 - progress * 2.8)
  })
  return null
}

function LandingScene({ onReady, progress = 0 }) {
  return (
    <Canvas
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.05
        onReady?.()
      }}
      camera={{ position: [8.4, 5.2, 10.8], fov: 38 }}
      shadows
      dpr={[1, 1.65]}
    >
      <color attach="background" args={['#080B18']} />
      <fog attach="fog" args={['#080B18', 10, 24]} />
      <ambientLight intensity={0.72} />
      <hemisphereLight args={['#92DFFF', '#080B18', 0.55]} />
      <directionalLight position={[7, 11, 8]} intensity={2.35} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-5, 4, 2]} color="#A855F7" intensity={22} distance={14} />
      <pointLight position={[5, 3, 4]} color="#00E5FF" intensity={18} distance={13} />
      <Particles />
      <WarehouseComplex />
      <CitySkyline />
      <mesh position={[0.8, -0.08, 0.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[22, 14]} />
        <meshPhysicalMaterial color="#0A0D1D" metalness={0.38} roughness={0.64} clearcoat={0.18} />
      </mesh>
      <mesh position={[1.2, -0.045, 1]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 4.1]} />
        <meshStandardMaterial color="#11162A" metalness={0.22} roughness={0.78} />
      </mesh>
      {[-1.7, 0, 1.7].map((z) => (
        <mesh key={z} position={[1.2, -0.02, z + 1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[13.5, 0.09]} />
          <meshBasicMaterial color="#DDE6F5" transparent opacity={z === 0 ? 0.48 : 0.25} />
        </mesh>
      ))}
      <RoadTrail z={-0.95} color="#00E5FF" offset={0} />
      <RoadTrail z={2.95} color="#A855F7" offset={5} />
      <Streetlight position={[-3.8, 0, 3.7]} />
      <Streetlight position={[4.2, 0, 3.7]} />
      <Float speed={0.45} rotationIntensity={0.008} floatIntensity={0.025}>
        <DetailedSemiTruck position={[1.8, -0.02, 0.6]} scale={0.62} progress={progress} />
      </Float>
      <HeroCamera progress={progress} />
    </Canvas>
  )
}

function CityDistributionHub({ name, position, accent = '#00E5FF', active, onSelect }) {
  const buildings = [
    [-1.42, -0.58, 0.82, 0.68, 1.18],
    [-0.52, -0.78, 0.72, 0.58, 1.65],
    [0.42, -0.68, 0.64, 0.78, 1.08],
    [1.28, -0.48, 0.58, 0.62, 1.42],
  ]
  return (
    <group position={position} onClick={(event) => { event.stopPropagation(); onSelect(name) }}>
      <mesh position={[0, 0.035, 0]} receiveShadow>
        <cylinderGeometry args={[2.55, 2.7, 0.12, 32]} />
        <meshStandardMaterial color="#17243C" metalness={0.38} roughness={0.55} />
      </mesh>
      {buildings.map(([x, z, w, d, h], i) => (
        <group key={i}>
          <mesh position={[x, h / 2 + 0.12, z]} castShadow>
            <boxGeometry args={[w, h, d]} />
            <meshPhysicalMaterial color={i % 2 ? '#243451' : '#1A2944'} metalness={0.44} roughness={0.32} clearcoat={0.18} />
          </mesh>
          {[-0.2, 0, 0.2].map((windowOffset) => (
            <mesh key={windowOffset} position={[x + windowOffset * w, h * 0.62 + 0.12, z + d / 2 + 0.006]}>
              <planeGeometry args={[w * 0.13, 0.11]} />
              <meshStandardMaterial color="#DDF8FF" emissive={accent} emissiveIntensity={2.1} />
            </mesh>
          ))}
        </group>
      ))}
      <RoundedBox args={[2.15, 0.92, 1.32]} radius={0.1} smoothness={3} position={[0, 0.48, 1.02]} castShadow>
        <meshPhysicalMaterial color="#203252" metalness={0.5} roughness={0.34} clearcoat={0.22} />
      </RoundedBox>
      {[-0.58, 0, 0.58].map((x) => (
        <mesh key={x} position={[x, 0.43, 1.69]}>
          <boxGeometry args={[0.42, 0.68, 0.035]} />
          <meshStandardMaterial color="#070B14" emissive={accent} emissiveIntensity={0.32} />
        </mesh>
      ))}
      {[-1.85, 1.85].map((x) => (
        <group key={x} position={[x, 0, 1.35]}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.045, 1.44, 10]} />
            <meshStandardMaterial color="#596276" metalness={0.78} />
          </mesh>
          <mesh position={[0.12, 1.4, 0]}>
            <boxGeometry args={[0.28, 0.07, 0.12]} />
            <meshStandardMaterial color="#DFFFFF" emissive={accent} emissiveIntensity={3.2} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, 1.35, 1.55]} color={accent} intensity={3.5} distance={5} />
      <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.22, 2.34, 32]} />
        <meshBasicMaterial color={active ? '#B6FF5C' : accent} transparent opacity={active ? 0.95 : 0.58} />
      </mesh>
      <Html position={[0, 2.7, 0]} center distanceFactor={12}>
        <button type="button" className={`hub-label ${active ? 'active' : ''}`} onClick={(event) => { event.stopPropagation(); onSelect(name) }}>{name}</button>
      </Html>
    </group>
  )
}

function RoadStrip({ curve, active, color = '#00E5FF', width = 1.05 }) {
  const geometry = useMemo(() => {
    const segments = 48
    const vertices = []
    const indices = []
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const point = curve.getPoint(t)
      const tangent = curve.getTangent(t).normalize()
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize()
      const left = point.clone().add(side.multiplyScalar(width / 2))
      const right = point.clone().add(side.multiplyScalar(-width / 2))
      vertices.push(left.x, 0.075, left.z, right.x, 0.075, right.z)
      if (i < segments) {
        const base = i * 2
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return geometry
  }, [curve, width])

  const edgeCurves = useMemo(() => {
    const makeOffset = (offset) => {
      const points = []
      for (let i = 0; i <= 48; i++) {
        const t = i / 48
        const point = curve.getPoint(t)
        const tangent = curve.getTangent(t).normalize()
        const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize()
        points.push(point.clone().add(side.multiplyScalar(offset)))
      }
      return new THREE.CatmullRomCurve3(points)
    }
    return [makeOffset(width / 2 + 0.12), makeOffset(-width / 2 - 0.12)]
  }, [curve, width])

  return (
    <group>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial color="#263454" emissive="#11182D" emissiveIntensity={0.18} roughness={0.68} metalness={0.18} />
      </mesh>
      {edgeCurves.map((edge, i) => (
        <mesh key={i} position={[0, 0.105, 0]}>
          <tubeGeometry args={[edge, 48, active ? 0.045 : 0.025, 6, false]} />
          <meshBasicMaterial color={i ? '#A855F7' : color} transparent opacity={active ? 1 : 0.68} />
        </mesh>
      ))}
      {Array.from({ length: 9 }).map((_, i) => {
        const t = (i + 0.5) / 9
        const point = curve.getPoint(t)
        const tangent = curve.getTangent(t)
        return (
          <mesh key={i} position={[point.x, 0.105, point.z]} rotation={[0, -Math.atan2(tangent.z, tangent.x), 0]}>
            <boxGeometry args={[0.34, 0.018, 0.055]} />
            <meshBasicMaterial color="#F5F7FF" />
          </mesh>
        )
      })}
    </group>
  )
}

function NetworkTruck({ curve, delay = 0, active = false }) {
  const ref = useRef()
  const wheelRefs = useRef([])
  const angle = useRef(0)
  const previous = useRef(0)
  useFrame((state) => {
    if (!ref.current) return
    const t = active ? ((state.clock.elapsedTime * 0.035 + delay) % 1) : delay
    const point = curve.getPoint(t)
    const tangent = curve.getTangent(t)
    const delta = t - previous.current
    angle.current += Math.abs(delta) * curve.getLength() / 0.32
    previous.current = t
    ref.current.position.set(point.x, 0.18, point.z)
    ref.current.rotation.y = -Math.atan2(tangent.z, tangent.x)
    wheelRefs.current.forEach((wheel) => {
      if (wheel) wheel.rotation.z = angle.current
    })
  })
  const wheels = [[-0.42, 0.05, 0.24], [0.42, 0.05, 0.24], [-0.42, 0.05, -0.24], [0.42, 0.05, -0.24]]
  return (
    <group ref={ref} scale={0.78}>
      <RoundedBox args={[1.12, 0.58, 0.48]} radius={0.06} smoothness={2} position={[-0.18, 0.45, 0]} castShadow>
        <meshPhysicalMaterial color="#DCE3EA" metalness={0.42} roughness={0.28} clearcoat={0.55} />
      </RoundedBox>
      <RoundedBox args={[0.52, 0.52, 0.46]} radius={0.07} smoothness={2} position={[0.58, 0.42, 0]} castShadow>
        <meshPhysicalMaterial color="#17344A" metalness={0.72} roughness={0.16} clearcoat={0.8} />
      </RoundedBox>
      <mesh position={[0.84, 0.47, 0]}>
        <boxGeometry args={[0.025, 0.22, 0.34]} />
        <meshPhysicalMaterial color="#86D6F4" emissive="#174B63" emissiveIntensity={0.5} transparent opacity={0.82} />
      </mesh>
      {[-0.18, 0.18].map((z) => (
        <mesh key={z} position={[0.86, 0.34, z]}>
          <boxGeometry args={[0.025, 0.09, 0.12]} />
          <meshStandardMaterial color="#FFF4C9" emissive="#FFF4C9" emissiveIntensity={4} />
        </mesh>
      ))}
      {wheels.map((position, i) => (
        <group key={i} position={position}>
          <group ref={(node) => { wheelRefs.current[i] = node }}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.16, 0.16, 0.09, 20]} />
              <meshStandardMaterial color="#090A0D" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0, position[2] > 0 ? 0.038 : -0.038]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.075, 0.075, 0.014, 18]} />
              <meshStandardMaterial color="#AAB4C5" metalness={0.9} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

function NetworkCamera({ controls, selectedRoute, focusTarget }) {
  const targetCamera = useRef(new THREE.Vector3(0, 27, 39))
  useEffect(() => {
    targetCamera.current.set(focusTarget?.cameraX ?? 0, selectedRoute ? 11 : 27, focusTarget?.cameraZ ?? (selectedRoute ? 15 : 39))
  }, [selectedRoute, focusTarget])
  useFrame((state) => {
    state.camera.position.lerp(targetCamera.current, 0.025)
    if (controls.current) controls.current.target.lerp(new THREE.Vector3(focusTarget?.x ?? 0, 0.35, focusTarget?.z ?? 0), 0.03)
  })
  return null
}

function NetworkScene({ routes, selectedRoute, onSelectRoute }) {
  const controls = useRef()
  const hubs = [
    { name: 'Hyderabad', p: [-5.8, 0.05, -3.2], accent: '#00E5FF' },
    { name: 'Vijayawada', p: [1.4, 0.05, -5.0], accent: '#A855F7' },
    { name: 'Visakhapatnam', p: [9.4, 0.05, -7.0], accent: '#FF4ECD' },
    { name: 'Chennai', p: [3.8, 0.05, 7.6], accent: '#B6FF5C' },
    { name: 'Kakinada', p: [10.8, 0.05, -3.2], accent: '#00E5FF' },
    { name: 'Rajahmundry', p: [7.8, 0.05, 0.8], accent: '#FF4ECD' },
    { name: 'Guntur', p: [-2.4, 0.05, -0.6], accent: '#A855F7' },
    { name: 'Bengaluru', p: [-5.8, 0.05, 10.2], accent: '#B6FF5C' },
    { name: 'Mumbai', p: [-14.8, 0.05, 3.8], accent: '#00E5FF' },
    { name: 'Pune', p: [-11.8, 0.05, 10.2], accent: '#FF4ECD' },
  ]
  const hubMap = Object.fromEntries(hubs.map((h) => [h.name, h.p]))
  const roadRoutes = useMemo(() => routes.map((route) => {
    const origin = hubMap[route.origin]
    const dest = hubMap[route.destination]
    if (!origin || !dest) return null
    const a = new THREE.Vector3(origin[0], 0.08, origin[2])
    const b = new THREE.Vector3(dest[0], 0.08, dest[2])
    const midpoint = a.clone().lerp(b, 0.5)
    const normal = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize()
    const bend = route.origin === 'Hyderabad' && route.destination === 'Visakhapatnam' ? 2.1 : 0.55
    const control = midpoint.add(normal.multiplyScalar(bend))
    return { route, curve: new THREE.QuadraticBezierCurve3(a, control, b) }
  }).filter(Boolean), [routes])

  const focusTarget = useMemo(() => {
    if (!selectedRoute) return null
    const selected = routes.find((route) => route.route === selectedRoute)
    if (!selected) return null
    const origin = hubMap[selected.origin]
    const dest = hubMap[selected.destination]
    if (!origin || !dest) return null
    const x = (origin[0] + dest[0]) / 2
    const z = (origin[2] + dest[2]) / 2
    return { x, z, cameraX: x, cameraZ: z + 10 }
  }, [selectedRoute, routes])

  const resetCamera = () => {
    if (!controls.current) return
    controls.current.object.position.set(0, 27, 39)
    controls.current.target.set(0, 0.2, 0)
    controls.current.update()
  }

  return (
    <>
      <button type="button" className="network-reset" onClick={resetCamera}>Reset camera</button>
      <Canvas
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.32
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.shadowMap.enabled = true
          gl.shadowMap.type = THREE.PCFSoftShadowMap
        }}
        camera={{ position: [0, 27, 39], fov: 53 }}
        shadows
        dpr={[1, 1.5]}
      >
        <color attach="background" args={['#080B18']} />
        <fog attach="fog" args={['#111B35', 18, 34]} />
        <hemisphereLight args={['#CDEEFF', '#182744', 1.45]} />
        <ambientLight intensity={0.82} />
        <directionalLight position={[5, 14, 8]} intensity={2.25} castShadow shadow-mapSize={[2048, 2048]} />
        <pointLight position={[-8, 5, 2]} color="#00E5FF" intensity={18} distance={18} />
        <pointLight position={[8, 5, -3]} color="#A855F7" intensity={18} distance={18} />
        <pointLight position={[0, 4, 7]} color="#F5F7FF" intensity={10} distance={14} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[48, 38]} />
          <meshStandardMaterial color="#111B35" roughness={0.68} metalness={0.22} />
        </mesh>
        {[-15, -10, -5, 0, 5, 10, 15].map((x) => (
          <mesh key={x} position={[x, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.025, 32]} />
            <meshBasicMaterial color="#31466D" />
          </mesh>
        ))}
        {roadRoutes.map(({ route, curve }, i) => (
          <group key={route.route} onClick={() => onSelectRoute(route.route)}>
            <RoadStrip curve={curve} active={selectedRoute === route.route} color={i === 1 ? '#FF4ECD' : i === 2 ? '#A855F7' : '#00E5FF'} />
          </group>
        ))}
        {hubs.map((hub) => {
          const active = selectedRoute === '' || routes.some((r) => r.route === selectedRoute && (r.origin === hub.name || r.destination === hub.name))
          return (
            <CityDistributionHub
              key={hub.name}
              name={hub.name}
              position={hub.p}
              accent={hub.accent}
              active={active}
              onSelect={(name) => {
                const match = routes.find((r) => r.origin === name || r.destination === name)
                if (match) onSelectRoute(match.route)
              }}
            />
          )
        })}
        {roadRoutes.map(({ route, curve }, i) => (
          <group key={`trucks-${route.route}`}>
            <NetworkTruck curve={curve} delay={i * 0.19} active={selectedRoute === route.route || i === 0} />
            {selectedRoute === route.route && <NetworkTruck curve={curve} delay={(i + 0.44) % 1} active />}
          </group>
        ))}
        <OrbitControls ref={controls} makeDefault enablePan enableZoom minDistance={7} maxDistance={24} />
        <NetworkCamera controls={controls} selectedRoute={selectedRoute} focusTarget={focusTarget} />
      </Canvas>
    </>
  )
}

function PageHeader({ title, sub }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title gradient-text">{title}</h1>
        <p className="page-sub">{sub}</p>
      </div>
      <div className="chip lime">Conceptual 3D · Synthetic Data</div>
    </div>
  )
}

function Kpi({ label, value, sub }) {
  return (
    <div className="kpi-box">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  )
}

function Landing({ onEnter }) {
  const [sceneReady, setSceneReady] = useState(false)
  useEffect(() => {
    const timeout = window.setTimeout(() => setSceneReady(true), 2200)
    return () => window.clearTimeout(timeout)
  }, [])
  return (
    <div className="landing-root">
      {!sceneReady && (
        <div className="scene-loading" role="status">
          <div className="scene-loading-orb" />
          <span>Initializing 3D logistics environment</span>
        </div>
      )}
      <section className="landing-hero">
        <div className="landing-canvas-layer">
          <SceneWrapper>
            <Suspense fallback={null}>
              <LandingScene onReady={() => setSceneReady(true)} progress={0} />
            </Suspense>
          </SceneWrapper>
        </div>
        <div className="landing-vignette" />
        <div className="landing-ui">
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="landing-ui-interactive">
            <div className="chip-row">
              <div className="chip">TEAM NUCLEUS</div>
              <div className="chip purple">PS-TRANS-01</div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: -25 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }} className="landing-ui-interactive landing-copy">
            <div className="landing-brand">CARGONEX</div>
            <div className="landing-headline">INTELLIGENCE BEHIND EVERY JOURNEY</div>
            <p className="landing-subtitle">AI-Powered Linehaul Transportation and Fleet Optimization.</p>
            <p className="landing-description">
              Predict cargo demand, explore connected corridors and optimize available fleet assets in a unified 3D command environment.
            </p>
            <button className="btn-neon-hero" type="button" onClick={onEnter}>
              <Play size={18} /> ENTER COMMAND CENTER <span aria-hidden="true">→</span>
            </button>
          </motion.div>
          <div className="chip-row landing-ui-interactive landing-event">
            <div className="chip pink">INFINITY HACKATHON</div>
            <div className="chip">Synthetic Decision Support Prototype</div>
          </div>
        </div>
      </section>

      <LandingHighlights />
      <NetworkPreview />
    </div>
  )
}

function LandingHighlights() {
  const highlights = [
    [BrainCircuit, 'AI DEMAND FORECASTING', 'Predict future cargo requirements using machine learning.', 'cyan'],
    [Truck, 'INTELLIGENT FLEET ALLOCATION', 'Allocate leased and spot vehicles efficiently.', 'purple'],
    [DollarSign, 'COST OPTIMIZATION', 'Find cost-efficient feasible transportation plans using Google OR-Tools.', 'pink'],
    [Globe2, '3D ROUTE VISUALIZATION', 'Explore connected logistics corridors in an interactive 3D environment.', 'lime'],
  ]
  return (
    <section className="landing-highlights">
      <div className="landing-section-kicker">CARGONEX INTELLIGENCE</div>
      <h2>SMARTER LOGISTICS. <span>INTELLIGENT DECISIONS.</span></h2>
      <div className="highlight-grid">
        {highlights.map(([Icon, title, text, accent]) => (
          <motion.div whileHover={{ y: -6 }} key={title} className={`highlight-card ${accent}`}>
            <div className="highlight-icon"><Icon size={22} /></div>
            <h3>{title}</h3>
            <p>{text}</p>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function NetworkPreview() {
  return (
    <section className="network-preview">
      <div>
        <div className="landing-section-kicker">CONCEPTUAL CORRIDORS</div>
        <h2>CONNECTED LINEHAUL NETWORK</h2>
        <div className="corridor-list">
          {['Hyderabad – Vijayawada', 'Hyderabad – Visakhapatnam', 'Vijayawada – Chennai'].map((route) => (
            <div className="corridor-route" key={route}><span />{route}</div>
          ))}
        </div>
        <p className="concept-label">Conceptual visualization — not live GPS tracking.</p>
      </div>
      <div className="network-preview-map" aria-label="Conceptual transportation network">
        <div className="preview-route preview-route-a" /><div className="preview-route preview-route-b" /><div className="preview-route preview-route-c" />
        <div className="preview-hub hub-hyd">HYD</div><div className="preview-hub hub-vja">VJA</div><div className="preview-hub hub-vtz">VTZ</div><div className="preview-hub hub-maa">MAA</div>
      </div>
    </section>
  )
}

export default function App() {
  const [entered, setEntered] = useState(false)
  const [activePage, setActivePage] = useState('command')
  const [health, setHealth] = useState(null)
  const [overview, setOverview] = useState(null)
  const [routes, setRoutes] = useState([])
  const [fleet, setFleet] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [apiError, setApiError] = useState('')
  const [forecast, setForecast] = useState(null)
  const [optResult, setOptResult] = useState(null)

  useEffect(() => {
    let mounted = true
    Promise.all([api.health(), api.overview(), api.routes(), api.fleet(), api.analytics()])
      .then(([h, o, r, f, a]) => {
        if (!mounted) return
        setHealth(h); setOverview(o); setRoutes(r.routes || []); setFleet(f.vehicles || []); setAnalytics(a)
        setApiError('')
      })
      .catch((err) => {
        if (!mounted) return
        setHealth({ ok: false })
        setApiError(`FastAPI backend unavailable: ${err.message}`)
      })
    return () => { mounted = false }
  }, [])

  const routeNames = overview?.routes?.length ? overview.routes : ROUTES
  const forecastRouteNames = overview?.forecast_routes?.length ? overview.forecast_routes : routeNames

  const page = useMemo(() => {
    if (activePage === 'command') {
      return (
        <CommandPage overview={overview} routes={routes} />
      )
    }
    if (activePage === 'forecast') return <ForecastPage routes={forecastRouteNames} forecast={forecast} setForecast={setForecast} setOptResult={setOptResult} />
    if (activePage === 'fleet') return <FleetPage fleet={fleet} routes={routeNames} />
    if (activePage === 'network') return <NetworkPage routes={routes} />
    if (activePage === 'optimize') return <OptimizePage routes={routeNames} forecast={forecast} result={optResult} setResult={setOptResult} overview={overview} />
    if (activePage === 'analytics') return <AnalyticsPage analytics={analytics} routes={routes} fleet={fleet} result={optResult} forecast={forecast} />
    return <SimulationPage routes={routeNames} fleet={fleet} />
  }, [activePage, overview, routes, fleet, analytics, forecast, optResult, routeNames, forecastRouteNames])

  if (!entered) return <Landing onEnter={() => setEntered(true)} />

  return (
    <div className="app-shell">
      <Navigation activePage={activePage} onSelect={setActivePage} onGoLanding={() => setEntered(false)} health={health} />
      <main className="main-viewport">
        {apiError && <div className="notice error"><AlertTriangle size={18} />{apiError}</div>}
        {page}
      </main>
    </div>
  )
}

function CommandPage({ overview, routes }) {
  const [selected, setSelected] = useState('')
  const selectedRoute = routes.find((r) => r.route === selected) || routes[0]
  return (
    <div>
      <PageHeader title="Command Center" sub="Interactive 3D operational view of the CARGONEX synthetic logistics network." />
      {overview && (
        <div className="kpi-grid" style={{ marginTop: '1rem' }}>
          <Kpi label="Cargo Records" value={overview.total_cargo_records} sub={`${overview.date_range.start} — ${overview.date_range.end}`} />
          <Kpi label="Available Fleet" value={overview.available_vehicles} sub={`${overview.available_fleet_capacity} t capacity`} />
          <Kpi label="Leased Available" value={overview.available_leased} sub={`of ${overview.total_leased}`} />
          <Kpi label="Spot Available" value={overview.available_spot} sub={`of ${overview.total_spot}`} />
        </div>
      )}
      {routes.length > 0 && (
        <div className="neon-panel" style={{ marginTop: '1rem' }}>
          <div className="field">
            <label>Transportation Corridor</label>
            <select className="ctrl" value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">Full Network Overview</option>
              {routes.map((route) => <option key={route.route} value={route.route}>{route.route}</option>)}
            </select>
          </div>
        </div>
      )}
      <div className="scene-stage" style={{ height: 520, marginTop: '1rem' }}>
        <SceneWrapper>
          <NetworkScene routes={routes} selectedRoute={selected} onSelectRoute={(name) => {
            const match = routes.find((r) => r.origin === name || r.destination === name || r.route === name)
            if (match) setSelected(match.route)
          }} />
        </SceneWrapper>
        <div className="scene-hud-top"><div className="hud-glass">3D Command View · Orbit & Zoom</div><div className="hud-glass">Conceptual Network</div></div>
      </div>
      {selectedRoute && (
        <div className="grid-3" style={{ marginTop: '1rem' }}>
          <div className="neon-panel"><div className="panel-heading"><Route size={16} /> Selected Corridor</div><strong>{selectedRoute.route}</strong></div>
          <div className="neon-panel purple"><div className="panel-heading">Available Fleet</div><strong>{selectedRoute.available_vehicles} vehicles · {selectedRoute.available_capacity} t</strong></div>
          <div className="neon-panel pink"><div className="panel-heading">Distance</div><strong>{selectedRoute.approx_km} km</strong></div>
        </div>
      )}
    </div>
  )
}

function ForecastPage({ routes, forecast, setForecast, setOptResult }) {
  const [route, setRoute] = useState(routes[0] || ROUTES[0])
  const [date, setDate] = useState('2026-01-15')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const run = async () => {
    setLoading(true); setError('')
    try {
      const result = await api.predict(route, date)
      setForecast(result); setOptResult(null)
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const history = forecast?.recent_history?.slice(-14).map((d) => ({ date: d.date.slice(5), demand: d.actual_demand })) || []
  const compare = forecast ? [
    ...history.map((d) => ({ date: d.date, Historical: d.demand })),
    { date: date.slice(5), Forecast: forecast.predicted_demand },
  ] : []

  return (
    <div>
      <PageHeader title="AI Demand Forecasting" sub="Random Forest pipeline predictions sourced from the trained CARGONEX model." />
      <div className="grid-2" style={{ marginTop: '1rem' }}>
        <section className="neon-panel">
          <div className="panel-heading"><BrainCircuit size={16} /> Forecast Controls</div>
          <div className="grid-2">
            <div className="field"><label>Route</label><select className="ctrl" value={route} onChange={(e) => setRoute(e.target.value)}>{routes.map((r) => <option key={r}>{r}</option>)}</select></div>
            <div className="field"><label>Future date</label><input className="ctrl" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          </div>
          <button className="btn-neon" style={{ marginTop: '1rem' }} type="button" onClick={run} disabled={loading || !route || !date}>{loading ? 'Predicting...' : 'Predict Cargo Demand'}</button>
          {error && <div className="notice error" style={{ marginTop: '1rem' }}>{error}</div>}
        </section>
        <section className="neon-panel purple">
          <div className="panel-heading"><Gauge size={16} /> Prediction</div>
          {forecast ? (
            <>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '3.2rem', color: '#00E5FF', textShadow: '0 0 24px rgba(0,229,255,.45)' }}>{forecast.predicted_demand}<small style={{ fontSize: '1rem', color: '#A3ADD0' }}> t</small></div>
              <div className="page-sub">{forecast.route} · {forecast.date} · {forecast.day_of_week}</div>
            </>
          ) : <div className="page-sub">Run a forecast to receive an actual model result.</div>}
        </section>
      </div>
      {forecast && (
        <section className="neon-panel" style={{ marginTop: '1rem', height: 360 }}>
          <div className="panel-heading"><Activity size={16} /> Historical Demand & Forecast</div>
          <ResponsiveContainer width="100%" height="90%">
            <LineChart data={compare}>
              <CartesianGrid stroke="#263050" strokeDasharray="4 4" />
              <XAxis dataKey="date" stroke="#8f9ac2" />
              <YAxis stroke="#8f9ac2" />
              <Tooltip contentStyle={{ background: '#11162A', border: '1px solid #00E5FF' }} />
              <Legend />
              <Line type="monotone" dataKey="Historical" stroke="#A855F7" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Forecast" stroke="#00E5FF" strokeWidth={3} dot />
            </LineChart>
          </ResponsiveContainer>
        </section>
      )}
    </div>
  )
}

function FleetPage({ fleet, routes }) {
  const [route, setRoute] = useState('All')
  const [type, setType] = useState('All')
  const [availability, setAvailability] = useState('All')
  const [items, setItems] = useState(fleet)

  useEffect(() => {
    api.fleet({ route, vehicleType: type, availability }).then((d) => setItems(d.vehicles || [])).catch(() => setItems(fleet))
  }, [route, type, availability, fleet])

  return (
    <div>
      <PageHeader title="Fleet Management" sub="Available and unavailable assets from data/fleet_data.csv." />
      <div className="neon-panel" style={{ marginTop: '1rem' }}>
        <div className="grid-3">
          <div className="field"><label>Route</label><select className="ctrl" value={route} onChange={(e) => setRoute(e.target.value)}><option>All</option>{routes.map((r) => <option key={r}>{r}</option>)}</select></div>
          <div className="field"><label>Vehicle type</label><select className="ctrl" value={type} onChange={(e) => setType(e.target.value)}><option>All</option><option>leased</option><option>spot</option></select></div>
          <div className="field"><label>Availability</label><select className="ctrl" value={availability} onChange={(e) => setAvailability(e.target.value)}><option>All</option><option>Available</option><option>Unavailable</option></select></div>
        </div>
      </div>
      <section className="neon-panel" style={{ marginTop: '1rem' }}>
        <div className="table-scroll">
          <table className="neon-table">
            <thead><tr><th>Vehicle</th><th>Type</th><th>Route</th><th>Capacity</th><th>Availability</th><th>Cost / Trip</th></tr></thead>
            <tbody>{items.map((v) => <tr key={v.vehicle_id}><td>{v.vehicle_id}</td><td><span className={`chip ${v.vehicle_type === 'leased' ? 'purple' : 'pink'}`}>{v.vehicle_type}</span></td><td>{v.route}</td><td>{v.capacity} t</td><td>{v.availability}</td><td>{v.cost_per_trip}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function NetworkPage({ routes }) {
  const [selected, setSelected] = useState(routes[0]?.route || '')
  const selectedRoute = routes.find((r) => r.route === selected) || routes[0]
  return (
    <div>
      <PageHeader title="3D Route Network" sub="Conceptual transportation visualization — not live GPS tracking." />
      <div className="scene-stage" style={{ height: 570, marginTop: '1rem' }}>
        <SceneWrapper>
          <NetworkScene routes={routes} selectedRoute={selected} onSelectRoute={(name) => {
            const match = routes.find((r) => r.origin === name || r.destination === name)
            if (match) setSelected(match.route)
          }} />
        </SceneWrapper>
        <div className="scene-hud-top"><div className="hud-glass">Orbit · zoom · select hubs</div><div className="hud-glass">CONCEPTUAL NETWORK</div></div>
      </div>
      {selectedRoute && (
        <div className="grid-3" style={{ marginTop: '1rem' }}>
          <div className="neon-panel"><div className="panel-heading"><Route size={16} /> Selected Route</div><strong>{selectedRoute.route}</strong></div>
          <div className="neon-panel purple"><div className="panel-heading">Available Fleet</div><strong>{selectedRoute.available_vehicles} vehicles · {selectedRoute.available_capacity} t</strong></div>
          <div className="neon-panel pink"><div className="panel-heading">Distance</div><strong>{selectedRoute.approx_km} km</strong></div>
        </div>
      )}
    </div>
  )
}

function OptimizePage({ routes, forecast, overview }) {
  const [options, setOptions] = useState([])
  const [route, setRoute] = useState('')
  const [values, setValues] = useState({
    cargo_demand_tons: '',
    leased_trucks_available: '',
    leased_capacity_tons_per_truck: '',
    leased_cost_per_truck: '',
    spot_trucks_available: '',
    spot_capacity_tons_per_truck: '',
    spot_cost_per_truck: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [workspaceResult, setWorkspaceResult] = useState(null)

  useEffect(() => {
    api.workspaceDefaults().then((data) => {
      setOptions(data.options || [])
      if (data.options?.length) setRoute(data.options[0].route)
    }).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    const option = options.find((item) => item.route === route)
    if (!option) return
    setValues((current) => ({
      ...current,
      leased_trucks_available: option.leased_trucks_available,
      leased_capacity_tons_per_truck: option.leased_capacity_tons_per_truck,
      leased_cost_per_truck: option.leased_cost_per_truck,
      spot_trucks_available: option.spot_trucks_available,
      spot_capacity_tons_per_truck: option.spot_capacity_tons_per_truck,
      spot_cost_per_truck: option.spot_cost_per_truck,
    }))
  }, [route, options])

  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }))
  const mandatoryFilled = values.cargo_demand_tons !== '' &&
    values.leased_trucks_available !== '' &&
    values.leased_capacity_tons_per_truck !== '' &&
    values.leased_cost_per_truck !== ''

  const run = async () => {
    if (!mandatoryFilled) {
      setError('Cargo demand and all leased-truck fields are mandatory.')
      return
    }
    const payload = {
      cargo_demand_tons: Number(values.cargo_demand_tons),
      leased_trucks_available: Number(values.leased_trucks_available),
      leased_capacity_tons_per_truck: Number(values.leased_capacity_tons_per_truck),
      leased_cost_per_truck: Number(values.leased_cost_per_truck),
      spot_trucks_available: Number(values.spot_trucks_available || 0),
      spot_capacity_tons_per_truck: Number(values.spot_capacity_tons_per_truck || 0),
      spot_cost_per_truck: Number(values.spot_cost_per_truck || 0),
    }
    setLoading(true); setError('')
    try { setWorkspaceResult(await api.workspaceOptimize(payload)) } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const r = workspaceResult
  return (
    <div>
      <PageHeader title="Optimization" sub="Fleet optimization workspace" />
      {overview && (
        <div className="kpi-grid optimization-overview" style={{ marginTop: '1rem' }}>
          <div className="kpi-box"><Database className="kpi-icon cyan" size={18} /><div className="kpi-label">Total Cargo Records</div><div className="kpi-value">{Number(overview.total_cargo_records).toLocaleString()}</div><div className="kpi-sub">{overview.date_range.start} — {overview.date_range.end}</div></div>
          <div className="kpi-box purple-accent"><Route className="kpi-icon purple" size={18} /><div className="kpi-label">Transportation Routes</div><div className="kpi-value">{options.length || overview.num_routes}</div><div className="kpi-sub">Routes across loaded datasets</div></div>
          <div className="kpi-box"><Truck className="kpi-icon cyan" size={18} /><div className="kpi-label">Available Leased</div><div className="kpi-value">{overview.available_leased}</div><div className="kpi-sub">of {overview.total_leased} leased vehicles</div></div>
          <div className="kpi-box pink-accent"><Truck className="kpi-icon pink" size={18} /><div className="kpi-label">Available Spot</div><div className="kpi-value">{overview.available_spot}</div><div className="kpi-sub">of {overview.total_spot} spot vehicles</div></div>
          <div className="kpi-box lime-accent"><Gauge className="kpi-icon lime" size={18} /><div className="kpi-label">Fleet Capacity</div><div className="kpi-value">{Number(overview.total_fleet_capacity).toLocaleString()} t</div><div className="kpi-sub">{Number(overview.available_fleet_capacity).toLocaleString()} t currently available</div></div>
        </div>
      )}

      <section className="neon-panel workspace-input-panel" style={{ marginTop: '1rem' }}>
        <div className="panel-heading"><Truck size={16} /> Transportation inputs</div>
        <p className="workspace-helper">Editable demo values — enter your own scenario. Leased and spot trucks are evaluated together; the objective is to minimize total truck rent/lease cost, regardless of truck type.</p>
        <div className="workspace-route"><div className="field"><label>Dataset Route</label><select className="ctrl" value={route} onChange={(e) => setRoute(e.target.value)}>{options.map((option) => <option key={option.route}>{option.route}</option>)}</select></div></div>
        <div className="workspace-input-grid">
          {[
            ['cargo_demand_tons', 'Cargo demand (tons)', true],
            ['leased_trucks_available', 'Leased trucks available', true],
            ['leased_capacity_tons_per_truck', 'Leased capacity (tons/truck)', true],
            ['leased_cost_per_truck', 'Leased cost (₹/truck)', true],
            ['spot_trucks_available', 'Spot trucks available', false],
            ['spot_capacity_tons_per_truck', 'Spot capacity (tons/truck)', false],
            ['spot_cost_per_truck', 'Spot cost (₹/truck)', false],
          ].map(([key, label, required]) => (
            <div className="field" key={key}>
              <label>{label}{required ? ' *' : ' (optional)'}</label>
              <input className="ctrl" type="number" min="0" value={values[key]} onChange={(e) => update(key, e.target.value)} />
            </div>
          ))}
        </div>
        <button className="workspace-submit" type="button" onClick={run} disabled={loading || !mandatoryFilled}>
          {loading ? <><span className="loading-spinner" /> Optimizing...</> : <><Cpu size={16} /> Optimize Fleet</>}
        </button>
        {error && <div className="notice error" style={{ marginTop: '1rem' }}>{error}</div>}
      </section>

      {r && (
        <section className="workspace-results">
          <div className="workspace-results-heading"><h2>Optimization results</h2><p>Results returned by your backend optimizer</p></div>
          <div className="notice info" style={{ marginTop: '.75rem' }}>
            <Info size={17} />
            <span><strong>Cost objective:</strong> {r.objective}</span>
          </div>
          <div className="workspace-result-grid">
            <div className="workspace-result-card"><Truck size={18} /><span>Leased trucks selected</span><strong>{r.leased_trucks_selected}</strong></div>
            <div className="workspace-result-card"><Truck size={18} /><span>Spot trucks selected</span><strong>{r.spot_trucks_selected}</strong></div>
            <div className="workspace-result-card"><DollarSign size={18} /><span>Total transportation cost</span><strong>₹{Number(r.total_transportation_cost).toLocaleString('en-IN')}</strong></div>
            <div className="workspace-result-card"><Gauge size={18} /><span>Demand transported (tons)</span><strong>{Number(r.demand_tons).toLocaleString()}</strong></div>
            <div className="workspace-result-card"><Gauge size={18} /><span>Total capacity (tons)</span><strong>{Number(r.total_capacity_tons).toLocaleString()}</strong></div>
            <div className="workspace-result-card"><Activity size={18} /><span>{r.unfilled_demand_tons > 0 ? 'Unfilled demand (tons)' : 'Unused capacity (tons)'}</span><strong>{Number(r.unfilled_demand_tons > 0 ? r.unfilled_demand_tons : r.unused_capacity_tons).toLocaleString()}</strong></div>
          </div>
          {r.status === 'Success' ? (
            <div className="workspace-response">
              <h3>Complete backend response</h3>
              <pre>{JSON.stringify(r, null, 2)}</pre>
            </div>
          ) : <div className="notice error">No feasible allocation could cover the entered demand with the available trucks.</div>}
        </section>
      )}
    </div>
  )
}

function AnalyticsPage({ analytics, routes = [], fleet = [], result = null, forecast = null }) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [year, setYear] = useState('All')
  const [route, setRoute] = useState('All')
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [sortAsc, setSortAsc] = useState(false)

  useEffect(() => {
    if (!analytics?.date_range) return
    setStartDate((current) => current || analytics.date_range.start)
    setEndDate((current) => current || analytics.date_range.end)
  }, [analytics])

  if (!analytics) return <div><PageHeader title="Analytics & Intelligence" sub="Backend analytics unavailable." /></div>

  const routeNames = [...new Set([...(analytics.route_performance || []).map((r) => r.route), ...routes.map((r) => r.name).filter(Boolean)])]
  const records = analytics.cargo_records || []
  const years = [...new Set(records.map((r) => r.date.slice(0, 4)))].sort()
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const filteredRecords = records.filter((r) => {
    if (startDate && r.date < startDate) return false
    if (endDate && r.date > endDate) return false
    if (year !== 'All' && r.date.slice(0, 4) !== year) return false
    if (route !== 'All' && r.route !== route) return false
    return true
  })

  const filteredFleet = fleet.filter((v) => (route === 'All' || v.route === route) && (category === 'All' || String(v.vehicle_type).toLowerCase() === category.toLowerCase()))
  const fleetByCategory = [
    { name: 'Leased', value: filteredFleet.filter((v) => String(v.vehicle_type).toLowerCase() === 'leased').length, color: '#00E5FF' },
    { name: 'Spot', value: filteredFleet.filter((v) => String(v.vehicle_type).toLowerCase() === 'spot').length, color: '#FF4ECD' },
  ]
  const fleetAvailability = [
    { name: 'Available', value: filteredFleet.filter((v) => v.availability === 'Available').length, color: '#65D38B' },
    { name: 'Unavailable', value: filteredFleet.filter((v) => v.availability !== 'Available').length, color: '#A855F7' },
  ]
  const totalCargo = filteredRecords.reduce((sum, r) => sum + Number(r.cargo_demand || 0), 0)
  const availableFleet = filteredFleet.filter((v) => v.availability === 'Available').length
  const baselineCost = filteredFleet.filter((v) => v.availability === 'Available').reduce((sum, v) => sum + Number(v.cost_per_trip || 0), 0)
  const utilization = availableFleet && filteredFleet.length ? (availableFleet / filteredFleet.length) * 100 : null

  const monthlyMap = {}
  filteredRecords.forEach((r) => {
    const key = r.date.slice(0, 7)
    if (!monthlyMap[key]) monthlyMap[key] = { sum: 0, count: 0 }
    monthlyMap[key].sum += Number(r.cargo_demand || 0)
    monthlyMap[key].count += 1
  })
  const monthlyDemand = Object.keys(monthlyMap).sort().map((key) => ({
    month: `${monthNames[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`,
    demand: Number(monthlyMap[key].sum.toFixed(1)),
  }))

  const routeRows = (analytics.route_performance || []).filter((r) => route === 'All' || r.route === route).map((r) => {
    const rf = fleet.filter((v) => v.route === r.route && (category === 'All' || String(v.vehicle_type).toLowerCase() === category.toLowerCase()))
    const available = rf.filter((v) => v.availability === 'Available')
    const routeCargo = filteredRecords.filter((record) => record.route === r.route)
    const routeDemand = routeCargo.reduce((sum, record) => sum + Number(record.cargo_demand || 0), 0)
    return {
      ...r,
      cargo_demand_total: Number(routeDemand.toFixed(1)),
      available_fleet: available.length,
      available_capacity: available.reduce((sum, v) => sum + Number(v.capacity || 0), 0),
      transportation_cost: available.reduce((sum, v) => sum + Number(v.cost_per_trip || 0), 0),
    }
  }).filter((r) => r.route.toLowerCase().includes(search.toLowerCase()))
  routeRows.sort((a, b) => sortAsc ? a.route.localeCompare(b.route) : b.route.localeCompare(a.route))

  const download = (name, content, type) => {
    const blob = new Blob([content], { type })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = name; a.click()
    URL.revokeObjectURL(url)
  }
  const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const routeCsv = ['Route,Cargo Demand,Available Fleet,Available Capacity,Transportation Cost,Status', ...routeRows.map((r) => [r.route, r.cargo_demand_total, r.available_fleet, r.available_capacity, r.transportation_cost, r.available_capacity < r.cargo_demand_average ? 'Capacity check required' : 'Calculated'].map(csvEscape).join(','))].join('\n')
  const downloadExcel = () => download('cargonex-analytics.xls', `<table><tr><th>Route</th><th>Demand</th><th>Available Fleet</th><th>Capacity</th><th>Cost</th></tr>${routeRows.map((r) => `<tr><td>${r.route}</td><td>${r.cargo_demand_total}</td><td>${r.available_fleet}</td><td>${r.available_capacity}</td><td>${r.transportation_cost}</td></tr>`).join('')}</table>`, 'application/vnd.ms-excel')
  const downloadPdf = () => {
    const lines = ['CARGONEX Analytics & Intelligence', `Filters: ${route} | ${year}`, `Records: ${filteredRecords.length}`, `Cargo demand: ${totalCargo.toFixed(1)} tons`, ...routeRows.map((r) => `${r.route}: demand ${r.cargo_demand_total}, available fleet ${r.available_fleet}, capacity ${r.available_capacity}`)]
    const stream = `BT /F1 10 Tf 50 790 Td 14 TL ${lines.map((line) => `(${line.replace(/[\\(\\)]/g, '')}) Tj T*`).join('\n')} ET`
    const objects = ['1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n', '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n', '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n', `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`, '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n']
    let pdf = '%PDF-1.4\n'; const offsets = [0]
    objects.forEach((obj) => { offsets.push(pdf.length); pdf += obj })
    const xref = pdf.length
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
    download('cargonex-analytics.pdf', pdf, 'application/pdf')
  }

  const kpis = [
    ['Total Cargo Records', filteredRecords.length, 'records', 'Filtered synthetic cargo observations'],
    ['Total Cargo Demand', totalCargo.toFixed(1), 'tons', 'Sum of filtered cargo demand'],
    ['Available Fleet', availableFleet, 'vehicles', 'Availability = Available'],
    ['Fleet Utilization', utilization == null ? 'N/A' : `${utilization.toFixed(1)}%`, '', 'Available vehicles / filtered fleet'],
    ['Baseline Available Cost', baselineCost ? baselineCost.toFixed(0) : 'N/A', 'currency units', 'Sum of available per-trip costs'],
    ['Optimized Cost', result?.total_transportation_cost ?? 'N/A', 'currency units', result ? 'Latest in-session OR-Tools result' : 'No optimization run in this session'],
  ]

  const resetFilters = () => {
    setStartDate(analytics.date_range?.start || '')
    setEndDate(analytics.date_range?.end || '')
    setYear('All')
    setRoute('All')
    setCategory('All')
  }
  const changeYear = (value) => {
    setYear(value)
    if (value === 'All') {
      setStartDate(analytics.date_range?.start || '')
      setEndDate(analytics.date_range?.end || '')
      return
    }
    const datasetStart = analytics.date_range?.start || `${value}-01-01`
    const datasetEnd = analytics.date_range?.end || `${value}-12-31`
    setStartDate(`${value}-01-01` < datasetStart ? datasetStart : `${value}-01-01`)
    setEndDate(`${value}-12-31` > datasetEnd ? datasetEnd : `${value}-12-31`)
  }
  const fleetAvailabilityRows = (analytics.route_performance || [])
    .filter((r) => route === 'All' || r.route === route)
    .map((r) => {
      const routeFleet = filteredFleet.filter((v) => v.route === r.route)
      const allocated = result?.route === r.route
        ? Number(result.leased_trucks_selected || 0) + Number(result.spot_trucks_selected || 0)
        : null
      return {
        route: r.route,
        available: routeFleet.filter((v) => v.availability === 'Available').length,
        unavailable: routeFleet.filter((v) => v.availability !== 'Available').length,
        allocated,
      }
    })
  const leasedCost = filteredFleet
    .filter((v) => v.availability === 'Available' && String(v.vehicle_type).toLowerCase() === 'leased')
    .reduce((sum, v) => sum + Number(v.cost_per_trip || 0), 0)
  const spotCost = filteredFleet
    .filter((v) => v.availability === 'Available' && String(v.vehicle_type).toLowerCase() === 'spot')
    .reduce((sum, v) => sum + Number(v.cost_per_trip || 0), 0)
  const costRows = [
    { name: 'Leased available', cost: leasedCost },
    { name: 'Spot available', cost: spotCost },
    { name: 'Latest optimized', cost: result?.total_transportation_cost ?? null },
  ]

  return (
    <div className="analytics-page">
      <PageHeader title="Analytics & Intelligence" sub="Data-driven insights into cargo demand, fleet utilization, route performance and transportation costs." />
      <div className="analytics-label">CONCEPTUAL 3D · SYNTHETIC DATA</div>
      <section className="analytics-filters">
        <label>From<input type="date" min={analytics.date_range?.start} max={endDate || analytics.date_range?.end} value={startDate} onChange={(e) => { const value = e.target.value; setStartDate(value); if (endDate && value > endDate) setEndDate(value) }} /></label>
        <label>To<input type="date" min={startDate || analytics.date_range?.start} max={analytics.date_range?.end} value={endDate} onChange={(e) => { const value = e.target.value; setEndDate(!startDate || value >= startDate ? value : startDate) }} /></label>
        <label>Year<select value={year} onChange={(e) => changeYear(e.target.value)}><option value="All">All</option>{years.map((y) => <option key={y}>{y}</option>)}</select></label>
        <label>Route<select value={route} onChange={(e) => setRoute(e.target.value)}><option>All</option>{routeNames.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}><option>All</option><option>Leased</option><option>Spot</option></select></label>
        <button type="button" className="analytics-reset" onClick={resetFilters}>Reset Filters</button>
      </section>
      <div className="analytics-kpis">
        {kpis.map(([title, value, unit, label]) => <div className="analytics-kpi" key={title}><div>{title}</div><strong>{value}</strong>{unit && <span>{unit}</span>}<small>{label}</small></div>)}
      </div>
      <div className="analytics-grid">
        <section className="neon-panel analytics-chart">
          <div className="panel-heading"><Activity size={16} /> Monthly Cargo Demand</div>
          {monthlyDemand.length ? <ResponsiveContainer width="100%" height={280}><AreaChart data={monthlyDemand} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}><CartesianGrid stroke="#263050" strokeDasharray="4 4" /><XAxis dataKey="month" stroke="#8f9ac2" /><YAxis stroke="#8f9ac2" /><Tooltip /><Legend /><Area type="monotone" dataKey="demand" name="Cargo demand (tons)" stroke="#00E5FF" fill="#00E5FF" fillOpacity={0.18} isAnimationActive={false} /></AreaChart></ResponsiveContainer> : <div className="analytics-empty">No cargo demand records are available for the selected period and route.</div>}
        </section>
        <section className="neon-panel analytics-chart">
          <div className="panel-heading"><Truck size={16} /> Fleet Distribution</div>
          {filteredFleet.length ? <ResponsiveContainer width="100%" height={280}><PieChart><Pie data={fleetByCategory} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} label isAnimationActive={false}>{fleetByCategory.map((e) => <Cell key={e.name} fill={e.color} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer> : <div className="analytics-empty">No fleet records match the selected route/category.</div>}
        </section>
        <section className="neon-panel analytics-chart">
          <div className="panel-heading"><Gauge size={16} /> Fleet Availability</div>
          {fleetAvailabilityRows.length ? <ResponsiveContainer width="100%" height={280}><BarChart data={fleetAvailabilityRows} margin={{ top: 8, right: 8, bottom: 24, left: 0 }}><CartesianGrid stroke="#263050" strokeDasharray="4 4" /><XAxis dataKey="route" stroke="#8f9ac2" interval={0} angle={-25} textAnchor="end" height={55} /><YAxis allowDecimals={false} stroke="#8f9ac2" /><Tooltip /><Legend /><Bar dataKey="available" name="Available" fill="#65D38B" isAnimationActive={false} /><Bar dataKey="allocated" name="Allocated (latest result)" fill="#00E5FF" isAnimationActive={false} /><Bar dataKey="unavailable" name="Unavailable" fill="#A855F7" isAnimationActive={false} /></BarChart></ResponsiveContainer> : <div className="analytics-empty">No fleet availability data matches the filters.</div>}
        </section>
        <section className="neon-panel analytics-chart">
          <div className="panel-heading"><DollarSign size={16} /> Cost & Fleet Status</div>
          <ResponsiveContainer width="100%" height={280}><BarChart data={costRows} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}><CartesianGrid stroke="#263050" strokeDasharray="4 4" /><XAxis dataKey="name" stroke="#8f9ac2" /><YAxis stroke="#8f9ac2" /><Tooltip /><Bar dataKey="cost" name="Cost" fill="#FFB020" isAnimationActive={false} /></BarChart></ResponsiveContainer>
          {!result && <small className="analytics-cost-note">Optimized cost: N/A — no optimization has been run in this session.</small>}
          <small className="analytics-cost-note">{analytics.cost_assumption}</small>
        </section>
      </div>
      <section className="neon-panel analytics-optimization">
        <div className="panel-heading"><Cpu size={16} /> Latest in-session optimization</div>
        {result ? <div className="analytics-opt-grid">
          <span><b>Route</b>{result.route}</span><span><b>Demand</b>{result.demand_tons ?? result.requested_demand_tons ?? 'N/A'} tons</span><span><b>Capacity</b>{result.total_capacity_tons ?? 'N/A'} tons</span><span><b>Cost</b>{result.total_transportation_cost ?? 'N/A'}</span><span><b>Status</b>{result.status || (result.demand_fully_covered ? 'Covered' : 'Check result')}</span>
        </div> : <div className="analytics-empty">No optimization result is available in the current session.</div>}
      </section>
      <section className="neon-panel analytics-table-panel">
        <div className="analytics-table-actions"><div className="panel-heading"><BarChart3 size={16} /> Route Performance</div><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search routes" /><button onClick={() => setSortAsc(!sortAsc)}>Sort route {sortAsc ? 'A-Z' : 'Z-A'}</button></div>
        <div className="analytics-table-wrap"><table><thead><tr><th>Route</th><th>Cargo demand</th><th>Available fleet</th><th>Available capacity</th><th>Cost</th><th>Optimization status</th></tr></thead><tbody>{routeRows.map((r) => <tr key={r.route}><td>{r.route}</td><td>{r.cargo_demand_total}</td><td>{r.available_fleet}</td><td>{r.available_capacity}</td><td>{r.transportation_cost.toFixed(0)}</td><td>{r.available_capacity < r.cargo_demand_average ? 'Insufficient capacity indication' : 'Capacity check passed'}</td></tr>)}</tbody></table></div>
      </section>
      <section className="neon-panel">
        <div className="panel-heading"><BrainCircuit size={16} /> Forecasting Performance</div>
        {forecast ? <div className="analytics-insights"><p>Model: {forecast.model}</p><p>Forecast horizon: 7-day outlook available</p><p>MAE / RMSE: Unavailable — the backend does not provide test-set metrics.</p></div> : <div className="analytics-empty">Forecast unavailable. Run a forecast to inspect model and horizon; test-set MAE/RMSE are not currently provided by the backend.</div>}
      </section>
      <section className="neon-panel">
        <div className="panel-heading"><Info size={16} /> CARGONEX Intelligence Insights</div>
        <div className="analytics-insights">
          {routeRows.length ? routeRows.map((r) => <p key={r.route}>• {r.route}: filtered cargo demand {r.cargo_demand_total} tons; {r.available_fleet} vehicles available; {r.available_capacity} tons capacity. {r.available_capacity < r.cargo_demand_average ? 'Available capacity is below route average demand and warrants review.' : 'Available capacity exceeds route average demand.'}</p>) : <p>No routes match the selected filters.</p>}
          <p>Illustrative suggestion: use the optimization module for route-specific allocation; these observations are calculated from synthetic dataset aggregates and do not assert real-world savings.</p>
        </div>
      </section>
      <section className="analytics-export"><button onClick={downloadPdf}>Download Analytics Report (PDF)</button><button onClick={downloadExcel}>Download Analytics Data (Excel)</button><button onClick={() => download('cargonex-route-performance.csv', routeCsv, 'text/csv')}>Download Route Performance (CSV)</button></section>
    </div>
  )
}

function SimulationPage({ routes, fleet = [] }) {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const [date, setDate] = useState(tomorrow.toISOString().slice(0, 10))
  const [route, setRoute] = useState(routes[0] || '')
  const [scenarioType, setScenarioType] = useState('Unexpected demand increase')
  const [scenarioDemand, setScenarioDemand] = useState('')
  const [forecast, setForecast] = useState(null)
  const [loadingForecast, setLoadingForecast] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [unavailableIds, setUnavailableIds] = useState([])
  const [leasedMultiplier, setLeasedMultiplier] = useState(1)
  const [spotMultiplier, setSpotMultiplier] = useState(1)
  const [history, setHistory] = useState([])

  useEffect(() => {
    if (!route || !date) return
    setLoadingForecast(true)
    setError('')
    api.predict(route, date).then((data) => {
      setForecast(data)
      setScenarioDemand((current) => current || String(data.predicted_demand))
    }).catch((e) => { setForecast(null); setError(e.message) })
      .finally(() => setLoadingForecast(false))
  }, [route, date])

  const routeFleet = fleet.filter((v) => v.route === route)
  const baselineDemand = Number(forecast?.predicted_demand || 0)
  const scenarioValue = Number(scenarioDemand)
  const difference = Number.isFinite(scenarioValue) ? scenarioValue - baselineDemand : 0
  const deviationPct = baselineDemand ? (difference / baselineDemand) * 100 : null
  const deviationStatus = !baselineDemand ? 'Unavailable' : Math.abs(deviationPct) <= 10 ? 'Near forecast' : difference > 0 ? (deviationPct >= 100 ? 'Major demand spike' : 'Above forecast') : 'Below forecast'

  const resetScenario = () => {
    setScenarioDemand(forecast ? String(forecast.predicted_demand) : '')
    setUnavailableIds([])
    setLeasedMultiplier(1)
    setSpotMultiplier(1)
    setScenarioType('Unexpected demand increase')
  }

  const run = async () => {
    setError('')
    if (!forecast) { setError('An AI forecast is required before running the simulation.'); return }
    if (!Number.isFinite(scenarioValue) || scenarioValue < 0) { setError('Scenario demand must be a non-negative number.'); return }
    setRunning(true)
    try {
      const data = await api.simulation({
        route,
        baseline_demand: baselineDemand,
        scenario_demand: scenarioValue,
        unavailable_vehicle_ids: unavailableIds,
        leased_cost_multiplier: Number(leasedMultiplier),
        spot_cost_multiplier: Number(spotMultiplier),
      })
      setResult(data)
    } catch (e) { setError(e.message) }
    finally { setRunning(false) }
  }

  const saveScenario = () => {
    if (!result) return
    setHistory((items) => [...items, { id: Date.now(), name: `${scenarioType} — ${route}`, date, route, forecast: baselineDemand, demand: scenarioValue, cost: result.scenario?.estimated_cost, status: result.scenario?.status }])
  }

  const exportCsv = () => {
    if (!result) return
    const rows = [
      ['Field', 'Value'],
      ['Planning date', date], ['Route', route], ['Scenario type', scenarioType],
      ['AI forecast', baselineDemand], ['Scenario demand', scenarioValue], ['Demand difference', difference],
      ['Baseline status', result.baseline?.status], ['Baseline cost', result.baseline?.estimated_cost],
      ['Scenario status', result.scenario?.status], ['Scenario cost', result.scenario?.estimated_cost],
      ['Baseline selected vehicles', (result.baseline?.selected_vehicle_ids || []).join(';')],
      ['Scenario selected vehicles', (result.scenario?.selected_vehicle_ids || []).join(';')],
    ]
    const csv = rows.map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href = url; a.download = 'cargonex-scenario.csv'; a.click(); URL.revokeObjectURL(url)
  }

  const exportPdf = () => {
    if (!result) return
    const lines = [
      'CARGONEX What-If Scenario Report',
      `Planning date: ${date}`, `Route: ${route}`, `Scenario type: ${scenarioType}`,
      `AI forecast: ${baselineDemand} tonnes`, `Scenario demand: ${scenarioValue} tonnes`,
      `Demand difference: ${difference} tonnes`, `Baseline status: ${baseline?.status}`,
      `Scenario status: ${scenario?.status}`, `Baseline cost: ${baseline?.estimated_cost}`,
      `Scenario cost: ${scenario?.estimated_cost}`, `Scenario shortage: ${scenario?.shortage} tonnes`,
    ]
    const stream = `BT /F1 10 Tf 50 790 Td 14 TL ${lines.map((line) => `(${line.replace(/[\\(\\)]/g, '')}) Tj T*`).join('\n')} ET`
    const objects = ['1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n', '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n', '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n', `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`, '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n']
    let pdf = '%PDF-1.4\n'
    const offsets = [0]
    objects.forEach((obj) => { offsets.push(pdf.length); pdf += obj })
    const xref = pdf.length
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
    const blob = new Blob([pdf], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href = url; a.download = 'cargonex-scenario.pdf'; a.click(); URL.revokeObjectURL(url)
  }

  const baseline = result?.baseline
  const scenario = result?.scenario
  const demandChart = [{ name: 'AI forecast', tonnes: baselineDemand }, { name: 'Scenario', tonnes: Number.isFinite(scenarioValue) ? scenarioValue : 0 }]
  const allocationChart = baseline && scenario ? [
    { name: 'Baseline', leased: baseline.leased_count, spot: baseline.spot_count },
    { name: 'Scenario', leased: scenario.leased_count, spot: scenario.spot_count },
  ] : []
  const costChart = baseline && scenario ? [{ name: 'Baseline', cost: baseline.estimated_cost || 0 }, { name: 'Scenario', cost: scenario.estimated_cost || 0 }] : []
  const additionalCost = baseline && scenario ? (Number(scenario.estimated_cost || 0) - Number(baseline.estimated_cost || 0)) : null

  return (
    <div>
      <PageHeader title="What-If Simulation" sub="Compare AI forecast demand with a hypothetical operating scenario using the existing fleet and OR-Tools optimizer." />
      <section className="neon-panel" style={{ marginTop: '1rem' }}>
        <div className="panel-heading"><SlidersHorizontal size={16} /> Scenario Configuration</div>
        <div className="simulation-grid">
          <div className="field"><label>Planning date</label><input className="ctrl" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="field"><label>Route</label><select className="ctrl" value={route} onChange={(e) => setRoute(e.target.value)}>{routes.map((r) => <option key={r}>{r}</option>)}</select></div>
          <div className="field"><label>Scenario type</label><select className="ctrl" value={scenarioType} onChange={(e) => setScenarioType(e.target.value)}>{['Unexpected demand increase','Unexpected demand decrease','Vehicle breakdown','Reduced leased vehicle availability','Reduced spot vehicle availability','Spot cost increase','Leased cost change','Combined disruption'].map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="field"><label>AI predicted demand (tonnes)</label><input className="ctrl" value={loadingForecast ? 'Loading…' : forecast ? forecast.predicted_demand : 'Unavailable'} readOnly /></div>
          <div className="field"><label>Scenario / actual order demand (tonnes)</label><input className="ctrl" type="number" min="0" value={scenarioDemand} onChange={(e) => setScenarioDemand(e.target.value)} /></div>
          <div className="field"><label>Leased cost multiplier</label><input className="ctrl" type="number" min="0.01" step="0.1" value={leasedMultiplier} onChange={(e) => setLeasedMultiplier(e.target.value)} /></div>
          <div className="field"><label>Spot cost multiplier</label><input className="ctrl" type="number" min="0.01" step="0.1" value={spotMultiplier} onChange={(e) => setSpotMultiplier(e.target.value)} /></div>
        </div>
        <div className="simulation-actions"><button className="btn-neon" type="button" onClick={run} disabled={running || loadingForecast}>{running ? 'Running…' : 'Run Both Optimizations'}</button><button className="btn-neon secondary" type="button" onClick={resetScenario}>Reset Scenario</button></div>
        {error && <div className="notice error" style={{ marginTop: '1rem' }}>{error}</div>}
      </section>

      <section className="neon-panel" style={{ marginTop: '1rem' }}>
        <div className="panel-heading"><Truck size={16} /> Simulated Fleet Availability</div>
        <div className="simulation-fleet">
          {routeFleet.map((v) => <label key={v.vehicle_id}><input type="checkbox" checked={unavailableIds.includes(v.vehicle_id)} onChange={(e) => setUnavailableIds((ids) => e.target.checked ? [...ids, v.vehicle_id] : ids.filter((id) => id !== v.vehicle_id))} /> {v.vehicle_id} · {v.vehicle_type} · {v.capacity} t · {v.availability}</label>)}
          {!routeFleet.length && <div className="analytics-empty">No fleet records are available for this route.</div>}
        </div>
      </section>

      <div className="kpi-grid simulation-kpis" style={{ marginTop: '1rem' }}>
        <Kpi label="AI Predicted" value={forecast ? `${baselineDemand} t` : 'N/A'} sub="Read-only model forecast" />
        <Kpi label="Scenario Demand" value={Number.isFinite(scenarioValue) ? `${scenarioValue} t` : 'N/A'} sub="Scenario / actual order" />
        <Kpi label="Demand Difference" value={`${difference >= 0 ? '+' : ''}${difference.toFixed(1)} t`} sub={deviationPct == null ? 'N/A' : `${deviationPct.toFixed(1)}% deviation`} />
        <Kpi label="Deviation Status" value={deviationStatus} sub="10% near-forecast threshold" />
      </div>

      <div className="analytics-grid" style={{ marginTop: '1rem' }}>
        <section className="neon-panel analytics-chart"><div className="panel-heading"><Activity size={16} /> Forecast vs Scenario Demand</div><ResponsiveContainer width="100%" height={280}><BarChart data={demandChart}><CartesianGrid stroke="#263050" strokeDasharray="4 4" /><XAxis dataKey="name" stroke="#8f9ac2" /><YAxis stroke="#8f9ac2" /><Tooltip /><Bar dataKey="tonnes" name="Tonnes" fill="#00E5FF" isAnimationActive={false} /></BarChart></ResponsiveContainer></section>
        <section className="neon-panel analytics-chart"><div className="panel-heading"><Truck size={16} /> Fleet Allocation</div>{allocationChart.length ? <ResponsiveContainer width="100%" height={280}><BarChart data={allocationChart}><CartesianGrid stroke="#263050" strokeDasharray="4 4" /><XAxis dataKey="name" stroke="#8f9ac2" /><YAxis allowDecimals={false} stroke="#8f9ac2" /><Tooltip /><Legend /><Bar dataKey="leased" name="Leased" fill="#00E5FF" isAnimationActive={false} /><Bar dataKey="spot" name="Spot" fill="#FF4ECD" isAnimationActive={false} /></BarChart></ResponsiveContainer> : <div className="analytics-empty">Run the simulation to compare allocations.</div>}</section>
        <section className="neon-panel analytics-chart"><div className="panel-heading"><DollarSign size={16} /> Transportation Cost</div>{costChart.length ? <ResponsiveContainer width="100%" height={280}><BarChart data={costChart}><CartesianGrid stroke="#263050" strokeDasharray="4 4" /><XAxis dataKey="name" stroke="#8f9ac2" /><YAxis stroke="#8f9ac2" /><Tooltip /><Bar dataKey="cost" name="Cost" fill="#FFB020" isAnimationActive={false} /></BarChart></ResponsiveContainer> : <div className="analytics-empty">Run the simulation to compare costs.</div>}</section>
      </div>

      {baseline && scenario && (
        <section className="neon-panel" style={{ marginTop: '1rem' }}>
          <div className="panel-heading"><Cpu size={16} /> Optimization Comparison</div>
          <div className="table-scroll"><table className="neon-table"><thead><tr><th>Plan</th><th>Demand</th><th>Leased</th><th>Spot</th><th>Capacity</th><th>Unused</th><th>Shortage</th><th>Cost</th><th>Status</th></tr></thead><tbody>
            {[['Baseline', baseline], ['Scenario', scenario]].map(([label, plan]) => <tr key={label}><td>{label}</td><td>{plan.demand}</td><td>{plan.leased_count}</td><td>{plan.spot_count}</td><td>{plan.total_capacity}</td><td>{plan.unused_capacity}</td><td>{plan.shortage}</td><td>{plan.estimated_cost}</td><td>{plan.status}</td></tr>)}
          </tbody></table></div>
          <div className="simulation-cost-summary">
            <span>Additional cost: {additionalCost == null ? 'N/A' : additionalCost.toFixed(2)}</span>
            <span>Baseline cost: {baseline.estimated_cost ?? 'N/A'}</span>
            <span>Scenario cost: {scenario.estimated_cost ?? 'N/A'}</span>
            <span>Cost per tonne (scenario): {scenario.demand ? (Number(scenario.estimated_cost || 0) / scenario.demand).toFixed(2) : 'N/A'}</span>
          </div>
          <small>{result.cost_assumption}</small>
        </section>
      )}

      {result && <section className="neon-panel" style={{ marginTop: '1rem' }}>
        <div className="panel-heading"><BrainCircuit size={16} /> CARGONEX AI DECISION CENTER</div>
        <div className="analytics-insights">
          <p>{difference > 0 ? `Scenario demand is ${difference.toFixed(1)} tonnes above the AI forecast (${deviationPct?.toFixed(1)}%).` : difference < 0 ? `Scenario demand is ${Math.abs(difference).toFixed(1)} tonnes below the AI forecast.` : 'Scenario demand matches the AI forecast.'}</p>
          <p>Baseline: {baseline?.status}. Scenario: {scenario?.status}. {scenario?.shortage > 0 ? `Remaining capacity shortage: ${scenario.shortage} tonnes.` : 'Scenario demand has capacity coverage in the calculated allocation.'}</p>
          <p>Selected scenario vehicles: {(scenario?.selected_vehicle_ids || []).join(', ') || 'None'}.</p>
          <p>Illustrative operational recommendation: review the calculated allocation and shortage above; this text is derived from optimizer status and demand, not a separate AI recommendation model.</p>
        </div>
        <div className="simulation-actions"><button className="btn-neon" type="button" onClick={saveScenario}>Save Scenario (Session)</button><button className="btn-neon secondary" type="button" onClick={exportCsv}>Export Scenario CSV</button><button className="btn-neon secondary" type="button" onClick={exportPdf}>Export Scenario PDF</button></div>
      </section>}

      {history.length > 0 && <section className="neon-panel" style={{ marginTop: '1rem' }}>
        <div className="panel-heading"><Database size={16} /> Scenario History (Current Session)</div>
        <div className="table-scroll"><table className="neon-table"><thead><tr><th>Name</th><th>Date</th><th>Route</th><th>Forecast</th><th>Scenario</th><th>Cost</th><th>Status</th></tr></thead><tbody>{history.map((h) => <tr key={h.id}><td>{h.name}</td><td>{h.date}</td><td>{h.route}</td><td>{h.forecast}</td><td>{h.demand}</td><td>{h.cost ?? 'N/A'}</td><td>{h.status}</td></tr>)}</tbody></table></div>
      </section>}
    </div>
  )
}

import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Html } from '@react-three/drei'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, BrainCircuit, Cpu, Globe2, Truck as TruckIcon } from 'lucide-react'
import SceneWrapper from './SceneWrapper'

gsap.registerPlugin(ScrollTrigger)

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const lerp = (a, b, t) => a + (b - a) * t

function HighwayRoad() {
  return (
    <group>
      <mesh position={[0, -0.04, -43]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 110]} />
        <meshPhysicalMaterial color="#101522" roughness={0.82} metalness={0.12} />
      </mesh>
      {[-3, 0, 3].map((x) => (
        <group key={x}>
          {Array.from({ length: 18 }).map((_, i) => (
            <mesh key={i} position={[x, -0.015, 8 - i * 6]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.12, 2.2]} />
              <meshBasicMaterial color="#DCE7F5" transparent opacity={0.72} />
            </mesh>
          ))}
        </group>
      ))}
      {[-8.7, 8.7].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.02, -43]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.12, 110]} />
            <meshBasicMaterial color={x < 0 ? '#00E5FF' : '#A855F7'} />
          </mesh>
          {Array.from({ length: 9 }).map((_, i) => (
            <mesh key={i} position={[x, 0.45, 5 - i * 12]} castShadow>
              <boxGeometry args={[0.12, 0.9, 0.12]} />
              <meshStandardMaterial color="#596276" metalness={0.75} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function Warehouse({ position = [0, 0, 0], final = false }) {
  return (
    <group position={position}>
      <mesh position={[0, 3.2, 0]} castShadow>
        <boxGeometry args={[15, 6.4, 8]} />
        <meshPhysicalMaterial color="#14182B" metalness={0.58} roughness={0.34} clearcoat={0.24} />
      </mesh>
      <mesh position={[0, 6.45, 0]} castShadow>
        <boxGeometry args={[15.6, 0.18, 8.55]} />
        <meshStandardMaterial color={final ? '#00E5FF' : '#A855F7'} emissive={final ? '#00E5FF' : '#A855F7'} emissiveIntensity={1.1} />
      </mesh>
      {[-4.8, 0, 4.8].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.65, 4.03]} castShadow>
            <boxGeometry args={[3.2, 3.3, 0.16]} />
            <meshStandardMaterial color="#05070F" metalness={0.5} roughness={0.26} />
          </mesh>
          <mesh position={[x, 3.36, 4.08]}>
            <boxGeometry args={[3.45, 0.1, 0.12]} />
            <meshStandardMaterial color="#00E5FF" emissive="#00E5FF" emissiveIntensity={1.8} />
          </mesh>
        </group>
      ))}
      {final && (
        <Html position={[0, 5.05, 4.18]} center transform distanceFactor={16}>
          <div className="warehouse-sign">CARGONEX</div>
        </Html>
      )}
    </group>
  )
}

function Truck({ progress }) {
  const truck = useRef()
  const wheelRefs = useRef([])
  const previousZ = useRef(8)
  const travelled = useMemo(() => progress * 103, [progress])
  const z = 8 - travelled

  useFrame(() => {
    if (!truck.current) return
    const wheelRadius = 0.43
    const distance = Math.abs(previousZ.current - z)
    const direction = previousZ.current > z ? 1 : -1
    wheelRefs.current.forEach((wheel) => {
      if (wheel) wheel.rotation.y += direction * (distance / wheelRadius)
    })
    previousZ.current = z
    truck.current.position.z = z
  })

  const wheelPositions = [[-2.05, 0.43, 0.86], [2.02, 0.43, 0.86], [-2.05, 0.43, -0.86], [2.02, 0.43, -0.86]]
  return (
    <group ref={truck} position={[0, 0.02, z]} rotation={[0, Math.PI, 0]} scale={0.78}>
      <mesh position={[0.05, 1.18, 0]} castShadow>
        <boxGeometry args={[3.95, 2.12, 1.82]} />
        <meshPhysicalMaterial color="#E8EDF7" metalness={0.48} roughness={0.28} clearcoat={0.72} />
      </mesh>
      <mesh position={[2.35, 1.05, 0]} castShadow>
        <boxGeometry args={[1.25, 1.72, 1.76]} />
        <meshPhysicalMaterial color="#151B2D" metalness={0.72} roughness={0.24} clearcoat={0.75} />
      </mesh>
      <mesh position={[2.99, 1.33, 0]}>
        <boxGeometry args={[0.018, 0.58, 1.28]} />
        <meshPhysicalMaterial color="#62CFFF" emissive="#177FA8" emissiveIntensity={0.12} transparent opacity={0.78} />
      </mesh>
      <mesh position={[3.03, 0.64, 0]}>
        <boxGeometry args={[0.12, 0.42, 1.48]} />
        <meshStandardMaterial color="#080A10" metalness={0.95} roughness={0.18} />
      </mesh>
      {[-0.63, 0.63].map((zPos) => (
        <mesh key={zPos} position={[3.11, 1.02, zPos]}>
          <boxGeometry args={[0.035, 0.22, 0.32]} />
          <meshStandardMaterial color="#F4FFFF" emissive="#DFFFFF" emissiveIntensity={2.8} />
        </mesh>
      ))}
      {wheelPositions.map((position, i) => (
        <group key={i} position={position} rotation={[0, 0, Math.PI / 2]}>
          <group ref={(node) => { wheelRefs.current[i] = node }}>
            <mesh castShadow>
              <cylinderGeometry args={[0.43, 0.43, 0.22, 28]} />
              <meshStandardMaterial color="#090A10" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.23, 0.23, 0.04, 18]} />
              <meshStandardMaterial color="#AAB4C5" metalness={0.92} roughness={0.16} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

function CityHub({ position, label, accent = '#00E5FF' }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[1.05, 1.35, 1.1, 24]} />
        <meshPhysicalMaterial color="#17152D" emissive={accent} emissiveIntensity={0.16} metalness={0.55} />
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <torusGeometry args={[1.22, 0.055, 8, 32]} />
        <meshBasicMaterial color={accent} />
      </mesh>
      <Html position={[0, 2.1, 0]} center distanceFactor={14}>
        <div className="hub-3d-label">{label}</div>
      </Html>
    </group>
  )
}

function Network({ progress }) {
  if (progress < 0.31) return null
  const opacity = clamp((progress - 0.31) / 0.12)
  return (
    <group position={[0, 0, -56]} scale={1 + opacity * 0.08}>
      <CityHub position={[-7, 0, 2]} label="HYDERABAD" />
      <CityHub position={[0, 0, -2]} label="VIJAYAWADA" />
      <CityHub position={[8, 0, 0]} label="VISAKHAPATNAM" accent="#A855F7" />
      <CityHub position={[2, 0, 7]} label="CHENNAI" accent="#FF4ECD" />
      {[[-7, 2, 0, -2], [-7, 2, 8, 0], [0, -2, 2, 7]].map((line, i) => (
        <mesh key={i} position={[(line[0] + line[2]) / 2, 0.8, (line[1] + line[3]) / 2]} rotation={[Math.PI / 2, 0, -Math.atan2(line[3] - line[1], line[2] - line[0])]}>
          <planeGeometry args={[Math.hypot(line[2] - line[0], line[3] - line[1]), 0.09]} />
          <meshBasicMaterial color={i === 1 ? '#A855F7' : '#00E5FF'} transparent opacity={opacity} />
        </mesh>
      ))}
      <Html position={[0, 5.5, 0]} center distanceFactor={22}>
        <div className="network-concept">CONCEPTUAL NETWORK · NOT LIVE GPS</div>
      </Html>
    </group>
  )
}

function IntelligenceScene({ progress }) {
  if (progress < 0.56) return null
  const nodes = [
    [-5.5, 2.2, -76, '#00E5FF', 'AI DEMAND'],
    [0, 3.4, -76, '#A855F7', 'OR-TOOLS'],
    [5.5, 2.2, -76, '#B6FF5C', 'FLEET PLAN'],
  ]
  return (
    <group>
      {nodes.map(([x, y, z, color, label]) => (
        <Float key={label} speed={1.4} floatIntensity={0.35}>
          <group position={[x, y, z]}>
            <mesh>
              <icosahedronGeometry args={[1.05, 1]} />
              <meshStandardMaterial color="#11162A" emissive={color} emissiveIntensity={0.42} wireframe />
            </mesh>
            <Html center distanceFactor={15}><div className="ai-node" style={{ borderColor: color }}>{label}</div></Html>
          </group>
        </Float>
      ))}
    </group>
  )
}

function SceneCamera({ progress, truckZ }) {
  const { camera } = useMemo(() => ({ camera: null }), [])
  useFrame((state) => {
    const p = progress
    let target
    if (p < 0.2) target = [8.5, 4.5, truckZ + 10]
    else if (p < 0.4) target = [7.2, 3.4, truckZ + 8]
    else if (p < 0.62) target = [12, 10.5, truckZ + 13]
    else if (p < 0.82) target = [8, 5.8, truckZ + 10]
    else target = [7.5, 3.8, truckZ + 9]
    state.camera.position.x = lerp(state.camera.position.x, target[0], 0.045)
    state.camera.position.y = lerp(state.camera.position.y, target[1], 0.045)
    state.camera.position.z = lerp(state.camera.position.z, target[2], 0.045)
    state.camera.lookAt(0, 1.3, truckZ - 3)
  })
  return null
}

function JourneyScene({ progress, truckReady }) {
  const truckZ = 8 - progress * 103
  return (
    <Canvas onCreated={() => truckReady()} shadows camera={{ position: [8.5, 4.5, 18], fov: 42 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#080B18']} />
      <fog attach="fog" args={['#080B18', 18, 125]} />
      <ambientLight intensity={0.72} />
      <hemisphereLight args={['#A9E8FF', '#080B18', 0.58]} />
      <directionalLight position={[8, 15, 10]} intensity={2.2} castShadow />
      <pointLight position={[0, 5, 8]} color="#00E5FF" intensity={20} distance={24} />
      <pointLight position={[0, 5, -96]} color="#A855F7" intensity={18} distance={22} />
      <HighwayRoad />
      <Warehouse position={[0, 0, 13]} />
      <Warehouse position={[0, 0, -103]} final />
      <Truck progress={progress} />
      <Network progress={progress} />
      <IntelligenceScene progress={progress} />
      <SceneCamera progress={progress} truckZ={truckZ} />
    </Canvas>
  )
}

export default function CinematicLanding({ onEnter }) {
  const [progress, setProgress] = useState(0)
  const [sceneReady, setSceneReady] = useState(false)

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? clamp(window.scrollY / max) : 0)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  useEffect(() => {
    gsap.utils.toArray('.journey-copy').forEach((element) => {
      gsap.fromTo(element, { opacity: 0, y: 30 }, {
        opacity: 1, y: 0, duration: 1,
        scrollTrigger: { trigger: element, start: 'top 78%', end: 'top 48%', scrub: 0.8 },
      })
    })
    return () => ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
  }, [])

  const overlayStage = (index) => clamp((progress - index * 0.2) * 5)
  return (
    <div className="cinematic-landing">
      {!sceneReady && <div className="scene-loading"><div className="scene-loading-orb" /><span>Initializing cinematic journey</span></div>}
      <div className="cinematic-fixed">
        <SceneWrapper>
          <Suspense fallback={null}>
            <JourneyScene progress={progress} truckReady={() => setSceneReady(true)} />
          </Suspense>
        </SceneWrapper>
        <div className="cinematic-vignette" />
        <div className="progress-rail"><div style={{ height: `${progress * 100}%` }} /></div>
      </div>

      <div className="journey-scroll">
        <section className="journey-stage stage-one">
          <div className="journey-copy" style={{ opacity: 0.35 + overlayStage(0) * 0.65 }}>
            <div className="chip-row"><div className="chip">TEAM NUCLEUS</div><div className="chip purple">PS-TRANS-01</div></div>
            <h1>CARGONEX</h1>
            <h2>EVERY JOURNEY BEGINS WITH A DECISION.</h2>
            <p>Efficient transportation starts with intelligent planning.</p>
          </div>
        </section>
        <section className="journey-stage">
          <div className="journey-copy right">
            <h2>CONNECTING DISTANCES.<br />DELIVERING POSSIBILITIES.</h2>
            <p>Realistic highway movement, tracked by a cinematic camera.</p>
          </div>
        </section>
        <section className="journey-stage">
          <div className="journey-copy">
            <h2>ONE NETWORK. MULTIPLE ROUTES.<br />SMARTER LOGISTICS.</h2>
            <p>Conceptual transportation visualization — not live GPS tracking.</p>
          </div>
        </section>
        <section className="journey-stage">
          <div className="journey-copy right">
            <h2>INTELLIGENCE THAT MOVES<br />LOGISTICS FORWARD.</h2>
            <p>Demand forecasting, fleet allocation and cost optimization work as one connected system.</p>
          </div>
        </section>
        <section className="journey-stage final-stage">
          <div className="journey-copy final-copy">
            <h1>CARGONEX</h1>
            <h2>INTELLIGENCE BEHIND EVERY JOURNEY</h2>
            <p>AI-POWERED LINEHAUL TRANSPORTATION AND FLEET OPTIMIZATION.</p>
            <button className="btn-neon-hero" type="button" onClick={onEnter}>
              ENTER COMMAND CENTER <ArrowRight size={18} />
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

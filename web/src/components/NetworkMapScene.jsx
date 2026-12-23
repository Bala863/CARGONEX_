import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CORRIDORS, HUBS } from '../data/hubs'
import { createCargoTruck, createWarehouseHub } from './truckFactory'

export default function NetworkMapScene({ activeRoute = 'All' }) {
  const containerRef = useRef(null)
  const routeRef = useRef(activeRoute)

  useEffect(() => {
    routeRef.current = activeRoute
  }, [activeRoute])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || 900
    const height = container.clientHeight || 500

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x030916)
    scene.fog = new THREE.FogExp2(0x030916, 0.02)

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 140)
    camera.position.set(1.2, 10.6, 13.8)

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.minDistance = 6
    controls.maxDistance = 26
    controls.maxPolarAngle = Math.PI / 2.15
    controls.target.set(0.7, 0.2, -0.3)

    // Lighting
    scene.add(new THREE.AmbientLight(0x3a6fb5, 1.1))
    const dirLight = new THREE.DirectionalLight(0x00d4ff, 1.8)
    dirLight.position.set(12, 18, 12)
    scene.add(dirLight)
    const fillLight = new THREE.DirectionalLight(0x3b82f6, 1.2)
    fillLight.position.set(-14, 10, -10)
    scene.add(fillLight)

    // Base futuristic map plane & glowing grid
    const baseGrid = new THREE.GridHelper(32, 32, 0x00d4ff, 0x0a2548)
    scene.add(baseGrid)

    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 32),
      new THREE.MeshStandardMaterial({
        color: 0x040e20,
        metalness: 0.7,
        roughness: 0.55,
        transparent: true,
        opacity: 0.85,
      })
    )
    plate.rotation.x = -Math.PI / 2
    plate.position.y = -0.02
    scene.add(plate)

    // Build warehouse hubs
    const hubMap = {}
    const hubMeshes = []
    for (const hub of HUBS) {
      const node = createWarehouseHub({ color: hub.color, label: hub.name.toUpperCase(), scale: 0.92 })
      node.position.set(hub.position[0], 0, hub.position[2])
      scene.add(node)
      hubMap[hub.id] = new THREE.Vector3(...hub.position)
      hubMeshes.push({ mesh: node, hub })
    }

    // Build glowing spline corridors + animated trucks
    const corridorObjects = []
    const movingTrucks = []

    for (const c of CORRIDORS) {
      const pStart = hubMap[c.from].clone().add(new THREE.Vector3(0, 0.25, 0))
      const pEnd = hubMap[c.to].clone().add(new THREE.Vector3(0, 0.25, 0))
      const mid = pStart.clone().lerp(pEnd, 0.5)
      mid.y += c.arcHeight

      const curve = new THREE.QuadraticBezierCurve3(pStart, mid, pEnd)

      // Glowing elevated arc
      const arcGeo = new THREE.TubeGeometry(curve, 48, 0.085, 8, false)
      const arcMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(c.color),
        transparent: true,
        opacity: 0.85,
      })
      const arcMesh = new THREE.Mesh(arcGeo, arcMat)
      scene.add(arcMesh)

      // Ground projection line (for vehicles traveling on ground deck)
      const groundCurve = new THREE.LineCurve3(
        new THREE.Vector3(pStart.x, 0.08, pStart.z),
        new THREE.Vector3(pEnd.x, 0.08, pEnd.z)
      )
      const roadLine = new THREE.Mesh(
        new THREE.TubeGeometry(groundCurve, 2, 0.14, 6, false),
        new THREE.MeshBasicMaterial({ color: 0x0b3b73, transparent: true, opacity: 0.7 })
      )
      scene.add(roadLine)

      // Add 2 animated trucks (1 leased forward, 1 spot reverse) per corridor
      const truckLeased = createCargoTruck({ type: 'leased', scale: 0.38, available: true })
      const truckSpot = createCargoTruck({ type: 'spot', scale: 0.35, available: true })
      scene.add(truckLeased, truckSpot)

      // Add energy pulse sphere traveling along arc
      const pulse = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      )
      scene.add(pulse)

      corridorObjects.push({ route: c.route, arcMat, curve, pulse, phase: Math.random() })
      movingTrucks.push(
        { route: c.route, truck: truckLeased, curve: groundCurve, t: Math.random(), dir: 1, speed: 0.11 },
        { route: c.route, truck: truckSpot, curve: groundCurve, t: Math.random(), dir: -1, speed: 0.085 }
      )
    }

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 900
      const h = container.clientHeight || 500
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    let rafId
    const clock = new THREE.Clock()

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(clock.getDelta(), 0.05)
      const elapsed = clock.getElapsedTime()
      const selected = routeRef.current

      // Pulse hub rings & beacons
      hubMeshes.forEach(({ mesh }, idx) => {
        mesh.userData.ring.rotation.z += dt * 0.6
        const s = 1 + Math.sin(elapsed * 3.2 + idx) * 0.06
        mesh.userData.ring.scale.set(s, s, 1)
      })

      // Animate glowing corridor arcs & pulse orbs
      for (const co of corridorObjects) {
        const isHighlighted = selected === 'All' || selected === co.route
        co.arcMat.opacity = isHighlighted ? 0.92 : 0.16
        co.phase = (co.phase + dt * 0.28) % 1
        co.pulse.position.copy(co.curve.getPoint(co.phase))
        co.pulse.visible = isHighlighted
      }

      // Animate trucks smoothly back and forth
      for (const item of movingTrucks) {
        item.t += dt * item.speed * item.dir
        if (item.t >= 0.94) {
          item.t = 0.94
          item.dir = -1
        } else if (item.t <= 0.06) {
          item.t = 0.06
          item.dir = 1
        }
        const pos = item.curve.getPoint(item.t)
        const aheadT = Math.min(1, Math.max(0, item.t + item.dir * 0.05))
        const lookPt = item.curve.getPoint(aheadT)
        item.truck.position.set(pos.x, 0.04, pos.z)
        item.truck.lookAt(lookPt.x, 0.04, lookPt.z)
        const active = selected === 'All' || selected === item.route
        item.truck.visible = active
        for (const w of item.truck.userData.wheels) w.rotation.x += dt * 5.2
      }

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', handleResize)
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}

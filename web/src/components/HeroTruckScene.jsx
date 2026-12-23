import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { createCargoTruck, createWarehouseHub } from './truckFactory'

export default function HeroTruckScene() {
  const containerRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || 800
    const height = container.clientHeight || 455

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x030916)
    scene.fog = new THREE.FogExp2(0x030916, 0.032)

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160)
    camera.position.set(8.5, 4.6, 9.8)
    camera.lookAt(-0.4, 1.0, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    // Lighting
    scene.add(new THREE.AmbientLight(0x2d5899, 1.05))
    const keyLight = new THREE.DirectionalLight(0x00d4ff, 2.2)
    keyLight.position.set(10, 14, 12)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x3b82f6, 1.6)
    rimLight.position.set(-10, 6, -12)
    scene.add(rimLight)

    const truckSpot = new THREE.PointLight(0x00d4ff, 2.2, 18)
    truckSpot.position.set(2.5, 4.2, 3.5)
    scene.add(truckSpot)

    // Digital grid floor
    const grid = new THREE.GridHelper(90, 60, 0x00d4ff, 0x0b2548)
    grid.position.y = 0
    scene.add(grid)

    // Highway deck
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 90),
      new THREE.MeshStandardMaterial({ color: 0x061224, metalness: 0.65, roughness: 0.45 })
    )
    road.rotation.x = -Math.PI / 2
    road.position.y = 0.02
    scene.add(road)

    // Glowing lane borders
    const edgeGeo = new THREE.BoxGeometry(0.1, 0.04, 90)
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff })
    const leftEdge = new THREE.Mesh(edgeGeo, edgeMat)
    leftEdge.position.set(-2.55, 0.03, 0)
    const rightEdge = leftEdge.clone()
    rightEdge.position.x = 2.55
    scene.add(leftEdge, rightEdge)

    // Dashed center line markers
    const dashes = []
    const dashGeo = new THREE.BoxGeometry(0.14, 0.04, 2.0)
    const dashMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    for (let z = -42; z <= 42; z += 5.5) {
      const dash = new THREE.Mesh(dashGeo, dashMat)
      dash.position.set(0, 0.035, z)
      scene.add(dash)
      dashes.push(dash)
    }

    // Highway light portals passing by
    const portals = []
    const postGeo = new THREE.BoxGeometry(0.12, 3.4, 0.12)
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x00d4ff,
      emissive: 0x0099cc,
      emissiveIntensity: 1.0,
    })
    for (let z = -40; z <= 40; z += 16) {
      const pGroup = new THREE.Group()
      const lPost = new THREE.Mesh(postGeo, postMat)
      lPost.position.set(-3.1, 1.7, 0)
      const rPost = lPost.clone()
      rPost.position.x = 3.1
      pGroup.add(lPost, rPost)
      pGroup.position.z = z
      scene.add(pGroup)
      portals.push(pGroup)
    }

    // Hero Cargo Truck (leased) + trailing companion truck (spot)
    const heroTruck = createCargoTruck({ type: 'leased', scale: 1.25, available: true })
    heroTruck.position.set(0.65, 0.03, 0.8)
    scene.add(heroTruck)

    const spotTruck = createCargoTruck({ type: 'spot', scale: 0.95, available: true })
    spotTruck.position.set(-1.35, 0.03, -6.2)
    scene.add(spotTruck)

    // Distant logistics hubs flanking the corridor
    const hubA = createWarehouseHub({ color: 0x00d4ff, label: 'HYD', scale: 0.95 })
    hubA.position.set(-8.8, 0, -10.5)
    const hubB = createWarehouseHub({ color: 0x3b82f6, label: 'VJA', scale: 0.9 })
    hubB.position.set(9.2, 0, -15.5)
    scene.add(hubA, hubB)

    // Floating energy particles
    const particleCount = 260
    const positions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44
      positions[i * 3 + 1] = 0.6 + Math.random() * 14
      positions[i * 3 + 2] = (Math.random() - 0.5) * 56
    }
    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ color: 0x00d4ff, size: 0.14, transparent: true, opacity: 0.72 })
    )
    scene.add(particles)

    // Pointer parallax
    const pointer = { x: 0, y: 0 }
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    }
    container.addEventListener('pointermove', handlePointerMove)

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 800
      const h = container.clientHeight || 455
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

      // Forward motion illusion along highway
      const speed = 11 * dt
      for (const dash of dashes) {
        dash.position.z -= speed
        if (dash.position.z < -42) dash.position.z += 88
      }
      for (const portal of portals) {
        portal.position.z -= speed
        if (portal.position.z < -40) portal.position.z += 96
      }

      // Spin truck wheels
      for (const w of heroTruck.userData.wheels) w.rotation.x += dt * 7.5
      for (const w of spotTruck.userData.wheels) w.rotation.x += dt * 7.5

      // Subtle suspension hover & beacon pulse
      heroTruck.position.y = 0.03 + Math.sin(elapsed * 5.2) * 0.018
      spotTruck.position.y = 0.03 + Math.sin(elapsed * 4.5 + 1.1) * 0.015
      hubA.userData.ring.rotation.z += dt * 0.6
      hubB.userData.ring.rotation.z -= dt * 0.6

      // Gentle camera sway with mouse parallax
      const targetX = 8.4 + pointer.x * 1.4 + Math.sin(elapsed * 0.35) * 0.55
      const targetY = 4.45 - pointer.y * 0.55 + Math.cos(elapsed * 0.25) * 0.18
      camera.position.x += (targetX - camera.position.x) * 0.05
      camera.position.y += (targetY - camera.position.y) * 0.05
      camera.lookAt(-0.4, 1.05, -0.5)

      particles.rotation.y += dt * 0.025
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      container.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('resize', handleResize)
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}

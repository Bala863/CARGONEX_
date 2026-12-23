import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { createCargoTruck, createTextSprite } from './truckFactory'

export default function FleetShowcaseScene({ selectedType = 'All' }) {
  const containerRef = useRef(null)
  const filterRef = useRef(selectedType)

  useEffect(() => {
    filterRef.current = selectedType
  }, [selectedType])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || 800
    const height = container.clientHeight || 350

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x030a18)

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80)
    camera.position.set(0.2, 3.9, 9.6)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.target.set(0, 1.0, 0)
    controls.minDistance = 5
    controls.maxDistance = 16
    controls.maxPolarAngle = Math.PI / 2.05

    scene.add(new THREE.AmbientLight(0x3a6fb5, 1.15))
    const keyLight = new THREE.DirectionalLight(0x00d4ff, 2.0)
    keyLight.position.set(8, 12, 10)
    scene.add(keyLight)
    const warmLight = new THREE.DirectionalLight(0xf59e0b, 1.2)
    warmLight.position.set(-8, 7, 8)
    scene.add(warmLight)

    const grid = new THREE.GridHelper(24, 24, 0x00d4ff, 0x091f3d)
    scene.add(grid)

    // Left pedestal: LEASED fleet vehicle
    const leasedGroup = new THREE.Group()
    leasedGroup.position.set(-2.6, 0, 0)
    const leasedRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.15, 48),
      new THREE.MeshBasicMaterial({ color: 0x00d4ff, side: THREE.DoubleSide })
    )
    leasedRing.rotation.x = -Math.PI / 2
    leasedRing.position.y = 0.03
    const leasedTruck = createCargoTruck({ type: 'leased', scale: 0.92, available: true })
    leasedTruck.rotation.y = Math.PI / 5
    const leasedLabel = createTextSprite('LEASED FLEET', 0x00d4ff)
    leasedLabel.position.set(0, 2.75, 0)
    leasedGroup.add(leasedRing, leasedTruck, leasedLabel)
    scene.add(leasedGroup)

    // Right pedestal: SPOT fleet vehicle
    const spotGroup = new THREE.Group()
    spotGroup.position.set(2.6, 0, 0)
    const spotRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.15, 48),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
    )
    spotRing.rotation.x = -Math.PI / 2
    spotRing.position.y = 0.03
    const spotTruck = createCargoTruck({ type: 'spot', scale: 0.92, available: true })
    spotTruck.rotation.y = -Math.PI / 5
    const spotLabel = createTextSprite('SPOT MARKET', 0xf59e0b)
    spotLabel.position.set(0, 2.75, 0)
    spotGroup.add(spotRing, spotTruck, spotLabel)
    scene.add(spotGroup)

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 800
      const h = container.clientHeight || 350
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
      const filter = filterRef.current

      leasedTruck.rotation.y += dt * 0.45
      spotTruck.rotation.y -= dt * 0.45
      leasedGroup.visible = filter === 'All' || filter === 'leased'
      spotGroup.visible = filter === 'All' || filter === 'spot'

      if (filter === 'leased') {
        leasedGroup.position.x += (0 - leasedGroup.position.x) * 0.08
      } else if (filter === 'spot') {
        spotGroup.position.x += (0 - spotGroup.position.x) * 0.08
      } else {
        leasedGroup.position.x += (-2.6 - leasedGroup.position.x) * 0.08
        spotGroup.position.x += (2.6 - spotGroup.position.x) * 0.08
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

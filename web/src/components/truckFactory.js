import * as THREE from 'three'

/**
 * Procedural 3D cargo truck builder (zero external asset downloads).
 * Visually distinguishes `leased` (deep navy + cyan livery) from
 * `spot` (steel blue + electric amber/cyan livery).
 */
export function createCargoTruck({ type = 'leased', scale = 1, available = true } = {}) {
  const group = new THREE.Group()
  const isLeased = type === 'leased'

  const containerColor = isLeased ? 0x0b2e5e : 0x1e293b
  const accentColor = isLeased ? 0x00d4ff : 0xf59e0b
  const cabColor = isLeased ? 0x0f3d7a : 0x334155
  const emissiveTint = available ? accentColor : 0xef4444

  // Chassis
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.2, 4.35),
    new THREE.MeshStandardMaterial({ color: 0x0a1220, metalness: 0.75, roughness: 0.35 })
  )
  chassis.position.set(0, 0.48, 0)
  group.add(chassis)

  // Cargo container
  const container = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 1.28, 3.05),
    new THREE.MeshStandardMaterial({
      color: containerColor,
      metalness: 0.55,
      roughness: 0.28,
      emissive: emissiveTint,
      emissiveIntensity: available ? 0.08 : 0.14,
    })
  )
  container.position.set(0, 1.22, -0.58)
  group.add(container)

  // Glowing side accent strips
  const stripGeo = new THREE.BoxGeometry(0.03, 0.1, 2.85)
  const stripMat = new THREE.MeshStandardMaterial({
    color: emissiveTint,
    emissive: emissiveTint,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  })
  const leftStrip = new THREE.Mesh(stripGeo, stripMat)
  leftStrip.position.set(-0.63, 1.05, -0.58)
  group.add(leftStrip)
  const rightStrip = leftStrip.clone()
  rightStrip.position.x = 0.63
  group.add(rightStrip)

  // Roof accent rail
  const roofRail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 2.6), stripMat)
  roofRail.position.set(0, 1.88, -0.58)
  group.add(roofRail)

  // Aerodynamic Cab
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.96, 1.1),
    new THREE.MeshStandardMaterial({ color: cabColor, metalness: 0.65, roughness: 0.25 })
  )
  cab.position.set(0, 1.02, 1.56)
  group.add(cab)

  // Windshield
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.42, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0x00d4ff,
      emissive: 0x0088cc,
      emissiveIntensity: 0.65,
      metalness: 0.9,
      roughness: 0.1,
    })
  )
  windshield.position.set(0, 1.18, 2.11)
  group.add(windshield)

  // Headlights
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  const headlightGeo = new THREE.BoxGeometry(0.24, 0.1, 0.06)
  const hlLeft = new THREE.Mesh(headlightGeo, headlightMat)
  hlLeft.position.set(-0.37, 0.68, 2.12)
  const hlRight = hlLeft.clone()
  hlRight.position.x = 0.37
  group.add(hlLeft, hlRight)

  // Taillights
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3b5c })
  const tlLeft = new THREE.Mesh(headlightGeo, tailMat)
  tlLeft.position.set(-0.42, 0.68, -2.12)
  const tlRight = tlLeft.clone()
  tlRight.position.x = 0.42
  group.add(tlLeft, tlRight)

  // Rotating Wheels
  const wheels = []
  const tireGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16)
  tireGeo.rotateZ(Math.PI / 2)
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.15 })
  const rimGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12)
  rimGeo.rotateZ(Math.PI / 2)
  const rimMat = new THREE.MeshStandardMaterial({
    color: emissiveTint,
    emissive: emissiveTint,
    emissiveIntensity: 0.55,
    metalness: 0.8,
    roughness: 0.2,
  })

  const wheelCoords = [
    [-0.58, 0.32, 1.48],
    [0.58, 0.32, 1.48],
    [-0.58, 0.32, -0.55],
    [0.58, 0.32, -0.55],
    [-0.58, 0.32, -1.52],
    [0.58, 0.32, -1.52],
  ]

  for (const [wx, wy, wz] of wheelCoords) {
    const wg = new THREE.Group()
    wg.add(new THREE.Mesh(tireGeo, tireMat))
    wg.add(new THREE.Mesh(rimGeo, rimMat))
    wg.position.set(wx, wy, wz)
    group.add(wg)
    wheels.push(wg)
  }

  group.scale.setScalar(scale)
  group.userData = { wheels, type, available }
  return group
}

/**
 * Procedural 3D logistics distribution warehouse with glowing dock lights & beacon ring.
 */
export function createWarehouseHub({ color = 0x00d4ff, label = 'HUB', scale = 1 } = {}) {
  const group = new THREE.Group()

  // Base pad
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.7, 0.12, 32),
    new THREE.MeshStandardMaterial({ color: 0x071428, metalness: 0.7, roughness: 0.35 })
  )
  pad.position.y = 0.06
  group.add(pad)

  // Glowing perimeter ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.42, 1.56, 48),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.14
  group.add(ring)

  // Main warehouse building
  const hall = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.72, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x0d213f, metalness: 0.6, roughness: 0.35 })
  )
  hall.position.set(0, 0.48, -0.08)
  group.add(hall)

  // Side control tower
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.18, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x102a50, metalness: 0.65, roughness: 0.25 })
  )
  tower.position.set(0.58, 0.7, 0.22)
  group.add(tower)

  // Illuminated dock doors
  const bayMat = new THREE.MeshBasicMaterial({ color })
  for (const bx of [-0.52, -0.18, 0.16]) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.04), bayMat)
    bay.position.set(bx, 0.3, 0.51)
    group.add(bay)
  }

  // Roof beacon mast
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
  )
  mast.position.set(0.58, 1.72, 0.22)
  group.add(mast)

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    new THREE.MeshBasicMaterial({ color })
  )
  beacon.position.set(0.58, 2.2, 0.22)
  group.add(beacon)

  // Floating canvas label sprite
  const labelSprite = createTextSprite(label, color)
  labelSprite.position.set(0, 2.85, 0)
  group.add(labelSprite)

  group.scale.setScalar(scale)
  group.userData = { ring, beacon }
  return group
}

export function createTextSprite(text, hexColor = 0x00d4ff) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')

  const colorStr = '#' + new THREE.Color(hexColor).getHexString()

  ctx.fillStyle = 'rgba(4, 14, 32, 0.86)'
  ctx.strokeStyle = colorStr
  ctx.lineWidth = 4
  roundRect(ctx, 20, 22, 472, 84, 22)
  ctx.fill()
  ctx.stroke()

  ctx.font = 'bold 42px Orbitron, Segoe UI, sans-serif'
  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 256, 65)

  const texture = new THREE.CanvasTexture(canvas)
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(2.9, 0.72, 1)
  return sprite
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

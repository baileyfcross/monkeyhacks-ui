import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Dice } from '@/games/siteRoller'
import { createMonkey } from './monkey'
import {
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  drawScreen,
  tints,
  type ScreenState,
  type ToolId,
} from './screens'

const FIELD_OF_VIEW = 32
const SCREEN = { width: 1.84, height: 1.38 }
const FLY_SECONDS = 1.1
const BANANA_COUNT = 36

interface Placement {
  x: number
  y: number
  yaw: number
  roll: number
}

interface Layout {
  /** Area the camera must always show. */
  bounds: { width: number; bottom: number; top: number }
  monitors: Record<ToolId, Placement>
}

// Wide screens stack monitors either side of the monkey. Phones put them on shelves above.
const wide: Layout = {
  bounds: { width: 8, bottom: -1.05, top: 5.15 },
  monitors: {
    deals: { x: -2.6, y: 2.88, yaw: 0.3, roll: 0.025 },
    duel: { x: 2.6, y: 2.88, yaw: -0.3, roll: -0.03 },
    roller: { x: -2.5, y: 0.95, yaw: 0.24, roll: 0 },
    plinko: { x: 2.5, y: 0.95, yaw: -0.24, roll: 0 },
  },
}
const tall: Layout = {
  bounds: { width: 4.75, bottom: -1.5, top: 8.3 },
  monitors: {
    deals: { x: -1.14, y: 5.75, yaw: 0.08, roll: 0.02 },
    duel: { x: 1.14, y: 5.75, yaw: -0.08, roll: -0.02 },
    roller: { x: -1.14, y: 3.6, yaw: 0.08, roll: -0.015 },
    plinko: { x: 1.14, y: 3.6, yaw: -0.08, roll: 0.015 },
  },
}

export interface ScreenBox {
  left: number
  top: number
  width: number
  height: number
}

interface Options {
  reducedMotion: boolean
  /** Reports where each monitor is on the page, so real links can sit on top of them. */
  onLayout: (id: ToolId, box: ScreenBox) => void
}

const standard = (color: string, roughness = 0.7, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness })

function roundedBox(
  size: [number, number, number],
  radius: number,
  surface: THREE.Material,
  position: [number, number, number] = [0, 0, 0],
) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 3, radius), surface)
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function bananaGeometry() {
  const geometry = new THREE.TorusGeometry(0.24, 0.075, 8, 14, 2.2)
  const position = geometry.getAttribute('position')
  const colors: number[] = []
  const point = new THREE.Vector3()
  const center = new THREE.Vector3()
  const yellow = new THREE.Color('#ffd93b')
  const brown = new THREE.Color('#5d4218')

  for (let index = 0; index < position.count; index += 1) {
    point.fromBufferAttribute(position, index)
    const along = Math.atan2(point.y, point.x) / 2.2
    const fromMiddle = Math.abs(along - 0.5) * 2
    center.set(point.x, point.y, 0).setLength(0.24)
    point.sub(center).multiplyScalar(1 - fromMiddle ** 4 * 0.7)
    point.add(center)
    position.setXYZ(index, point.x, point.y, point.z)
    colors.push(...(fromMiddle > 0.94 ? brown : yellow).toArray())
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  geometry.center()
  return geometry
}

function createMonitor(id: ToolId) {
  const group = new THREE.Group()
  const casing = standard('#b9b09c', 0.75)
  const canvas = document.createElement('canvas')
  canvas.width = SCREEN_WIDTH
  canvas.height = SCREEN_HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4

  // Old monitors have glass that bulges outward.
  const glass = new THREE.PlaneGeometry(SCREEN.width, SCREEN.height, 20, 16)
  const position = glass.getAttribute('position')
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index) / (SCREEN.width / 2)
    const y = position.getY(index) / (SCREEN.height / 2)
    position.setZ(index, 0.07 * (1 - x * x) * (1 - y * y))
  }
  const screen = new THREE.Mesh(
    glass,
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  )
  screen.position.set(0, 0.1, 0.33)

  group.add(
    roundedBox([2.16, 1.86, 0.55], 0.1, casing),
    roundedBox([1.7, 1.45, 0.9], 0.15, casing, [0, 0, -0.6]),
    roundedBox([1.98, 1.52, 0.06], 0.03, standard('#14171c', 0.4), [0, 0.1, 0.28]),
    screen,
  )
  for (const x of [0.55, 0.75]) {
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.055, 0.06, 18),
      standard('#4a463d'),
    )
    knob.rotation.x = Math.PI / 2
    knob.position.set(x, -0.79, 0.3)
    group.add(knob)
  }
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 12, 10),
    new THREE.MeshBasicMaterial({ color: tints[id] }),
  )
  led.position.set(0.92, -0.79, 0.29)
  const glow = new THREE.PointLight(tints[id], 2.4, 4.5)
  glow.position.set(0, 0, 1)
  group.add(led, glow)

  return { id, group, screen, context, texture, glow }
}

function createRoom(scene: THREE.Scene) {
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), standard('#1c2633', 0.95))
  wall.position.set(0, 5, -3)
  wall.receiveShadow = true

  const desk = roundedBox([11, 0.28, 3.1], 0.08, standard('#6b4329', 0.6), [0, -0.14, 0.15])
  const deskFront = roundedBox([10.6, 5, 0.2], 0.05, standard('#3a2417', 0.8), [0, -2.7, 1.3])
  scene.add(wall, desk, deskFront)

  // Wall panels give the lights something to catch.
  const panel = standard('#243143', 0.85)
  for (let column = -5; column <= 5; column += 1) {
    for (let row = 0; row < 5; row += 1) {
      const tile = roundedBox([1.94, 1.94, 0.1], 0.05, panel, [column * 2, row * 2 + 0.6, -2.96])
      tile.castShadow = false
      scene.add(tile)
    }
  }

  // Loose cables hanging across the back wall
  const cable = standard('#0c0f14', 0.6)
  for (let index = 0; index < 9; index += 1) {
    const start = -7.5 + index * 1.5
    const length = 2.5 + ((index * 7) % 4)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(start, 9.5, -2.6),
      new THREE.Vector3(start + length * 0.3, 4.6 - (index % 3) * 0.8, -2.4),
      new THREE.Vector3(start + length * 0.7, 4.2 - (index % 4) * 0.7, -2.4),
      new THREE.Vector3(start + length, 9.5, -2.6),
    ])
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.045, 8), cable))
  }

  // Server racks at the edges, with blinking lights
  const rackX = [-5.6, 5.6]
  const leds = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.07, 0.04, 0.02),
    new THREE.MeshBasicMaterial(),
    rackX.length * 14 * 8,
  )
  const matrix = new THREE.Matrix4()
  let ledIndex = 0
  for (const x of rackX) {
    scene.add(roundedBox([2, 6.4, 1.2], 0.06, standard('#10151c', 0.5, 0.4), [x, 2.6, -1.8]))
    for (let row = 0; row < 14; row += 1) {
      scene.add(
        roundedBox([1.75, 0.32, 0.05], 0.02, standard('#1d2530', 0.5, 0.3), [
          x,
          row * 0.42 + 0.1,
          -1.18,
        ]),
      )
      for (let light = 0; light < 8; light += 1) {
        matrix.makeTranslation(x - 0.7 + light * 0.13, row * 0.42 + 0.1, -1.14)
        leds.setMatrixAt(ledIndex, matrix)
        leds.setColorAt(ledIndex, new THREE.Color('#35ff9a'))
        ledIndex += 1
      }
    }
  }
  scene.add(leds)

  return leds
}

function createDeskClutter(scene: THREE.Scene, banana: THREE.BufferGeometry) {
  const base = roundedBox([1.5, 0.08, 0.5], 0.03, standard('#23282f', 0.5), [0, 0.06, 0.98])
  base.rotation.x = 0.1
  const keys = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.085, 0.05, 0.085, 2, 0.015),
    standard('#ffffff', 0.6),
    13 * 4,
  )
  const matrix = new THREE.Matrix4()
  const keyColors = ['#d9d3c4', '#d9d3c4', '#d9d3c4', '#f4a460', '#5fb8ae'].map(
    (color) => new THREE.Color(color),
  )
  for (let index = 0; index < 52; index += 1) {
    const column = index % 13
    const row = Math.floor(index / 13)
    matrix.makeTranslation((column - 6) * 0.108, 0.055, (row - 1.5) * 0.108)
    keys.setMatrixAt(index, matrix)
    keys.setColorAt(index, keyColors[(index * 7 + row) % keyColors.length]!)
  }
  base.add(keys)

  const mug = new THREE.Group()
  const mugColor = standard('#f4a460', 0.35)
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.36, 28), mugColor)
  const coffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.01, 24),
    standard('#2a160b', 0.2),
  )
  coffee.position.y = 0.181
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 10, 20), mugColor)
  handle.position.x = 0.19
  mug.add(cup, coffee, handle)
  mug.position.set(1.22, 0.18, 1.1)
  mug.traverse((object) => (object.castShadow = true))
  scene.add(base, mug)

  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })
  const placements = [
    [-1.2, 1.25, 0.4],
    [-1.42, 1.02, 2.2],
    [1.75, 1.32, 4],
  ] as const
  for (const [x, z, turn] of placements) {
    const mesh = new THREE.Mesh(banana, skin)
    mesh.position.set(x, 0.08, z)
    mesh.rotation.set(-Math.PI / 2, 0, turn)
    mesh.castShadow = true
    scene.add(mesh)
  }
}

/** Glowing banana sign on the wall behind the monkey. */
function createNeonSign(banana: THREE.BufferGeometry) {
  const sign = new THREE.Group()
  const outline = new THREE.Mesh(
    banana,
    new THREE.MeshBasicMaterial({ color: '#ffe45c', toneMapped: false }),
  )
  outline.scale.setScalar(2.3)
  outline.rotation.z = -2.6
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.03, 12, 64),
    new THREE.MeshBasicMaterial({ color: '#ff8a3c', toneMapped: false }),
  )
  const light = new THREE.PointLight('#ffb03c', 9, 6)
  light.position.z = 0.7
  sign.add(outline, ring, light)
  sign.position.set(0, 3.35, -2.6)
  return { sign, light }
}

export function createMissionControl(canvas: HTMLCanvasElement, options: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  const isTouch = window.matchMedia('(pointer: coarse)').matches
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? 1.5 : 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.shadowMap.enabled = true

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#0b1017')
  scene.fog = new THREE.Fog('#0b1017', 14, 34)
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60)

  scene.add(new THREE.HemisphereLight('#a9c8ff', '#4a3020', 1.7))
  const key = new THREE.SpotLight('#ffd9ae', 170, 26, 0.72, 0.8)
  key.position.set(1.5, 8.5, 6.5)
  key.target.position.set(0, 0.8, 0)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.03
  const rim = new THREE.PointLight('#38e0d0', 14, 7)
  rim.position.set(-1.1, 2.7, -1.6)
  scene.add(key, key.target, rim)

  const leds = createRoom(scene)
  const banana = bananaGeometry()
  createDeskClutter(scene, banana)
  const neon = createNeonSign(banana)
  scene.add(neon.sign)

  const monkey = createMonkey()
  scene.add(monkey.root)

  const monitors = (Object.keys(tints) as ToolId[]).map(createMonitor)
  scene.add(...monitors.map(({ group }) => group))
  const shelves = [2.6, 4.75].map((y) =>
    roundedBox([4.7, 0.12, 1.5], 0.04, standard('#6b4329', 0.6), [0, y, -0.25]),
  )
  scene.add(...shelves)

  const rain = new THREE.InstancedMesh(
    banana,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
    BANANA_COUNT,
  )
  rain.frustumCulled = false
  rain.visible = false
  scene.add(rain)
  const drops = Array.from({ length: BANANA_COUNT }, () => ({
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    spin: new THREE.Vector3(),
  }))

  const state: ScreenState = { rollingUntil: 0 }
  const pointer = new THREE.Vector2()
  const home = new THREE.Vector3()
  const target = new THREE.Vector3()
  const lookingAt = new THREE.Vector3()
  const scratch = new THREE.Vector3()
  const dummy = new THREE.Object3D()
  const ledColor = new THREE.Color()

  let focused: ToolId | null = null
  let excitedUntil = 0
  let time = 1 // At 0 the monkey is mid-blink, which reduced motion would freeze.
  let lastFrame = 0
  let lastScreenDraw = -1
  let frame = 0
  let visible = true
  /** Progress runs from 0 at the desk to 1 at the glass. */
  let flight: {
    id: ToolId
    progress: number
    direction: 1 | -1
    from: THREE.Vector3
    done?: () => void
  } | null = null

  const monitorFor = (id: ToolId) => monitors.find((monitor) => monitor.id === id)!

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height

    const layout = camera.aspect < 1 ? tall : wide
    const { bounds } = layout
    const slope = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2))
    const distance = Math.max(
      (bounds.top - bounds.bottom) / 2 / slope,
      bounds.width / 2 / slope / camera.aspect,
    )
    target.set(0, (bounds.top + bounds.bottom) / 2, 0.4)
    home.set(0, target.y + 0.35, distance + 0.4)
    camera.updateProjectionMatrix()

    for (const { id, group } of monitors) {
      const { x, y, yaw, roll } = layout.monitors[id]
      group.position.set(x, y, 0)
      group.rotation.set(0, yaw, roll)
    }
    for (const shelf of shelves) shelf.visible = layout === tall
    neon.sign.visible = layout === wide
    render(0)
  }

  function moveCamera(delta: number) {
    if (flight) {
      flight.progress = THREE.MathUtils.clamp(
        flight.progress + (flight.direction * delta) / FLY_SECONDS,
        0,
        1,
      )
      const eased = flight.progress ** 3
      const { screen } = monitorFor(flight.id)
      const center = screen.getWorldPosition(scratch)
      const slope = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2))
      // Close enough for the glass to fill the view, with a little casing at the edges.
      const distance =
        Math.min(SCREEN.height / 2 / slope, SCREEN.width / 2 / slope / camera.aspect) * 1.06
      const end = new THREE.Vector3(0, 0, 1)
        .transformDirection(screen.matrixWorld)
        .multiplyScalar(distance)
        .add(center)
      camera.position.lerpVectors(flight.from, end, eased)
      lookingAt.lerpVectors(target, center, Math.min(1, flight.progress * 1.4))
      camera.lookAt(lookingAt)
      if (flight.progress === 1) flight.done?.()
      if (flight.progress === 0) flight = null
      return
    }

    const ease = delta ? 1 - Math.exp(-delta * 4) : 1
    scratch.set(home.x + pointer.x * 0.55, home.y + pointer.y * 0.3, home.z)
    camera.position.lerp(scratch, ease)
    camera.lookAt(target)
  }

  function reportLayout() {
    const { clientWidth, clientHeight } = canvas
    for (const { id, screen } of monitors) {
      let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        scratch.set((x * SCREEN.width) / 2, (y * SCREEN.height) / 2, 0)
        screen.localToWorld(scratch).project(camera)
        const pixelX = ((scratch.x + 1) / 2) * clientWidth
        const pixelY = ((1 - scratch.y) / 2) * clientHeight
        left = Math.min(left, pixelX)
        right = Math.max(right, pixelX)
        top = Math.min(top, pixelY)
        bottom = Math.max(bottom, pixelY)
      }
      options.onLayout(id, { left, top, width: right - left, height: bottom - top })
    }
  }

  function updateRain(delta: number) {
    if (!rain.visible) return
    let falling = false
    drops.forEach(({ position, velocity, spin }, index) => {
      velocity.y -= 11 * delta
      position.addScaledVector(velocity, delta)
      // Bounce once off the desk, then roll off the front.
      if (position.y < 0.1 && velocity.y < 0 && position.z < 1.7 && position.y > -0.4) {
        position.y = 0.1
        velocity.y *= -0.45
        velocity.z += 1.2
      }
      if (position.y > -6) falling = true
      dummy.position.copy(position)
      dummy.rotation.set(spin.x * time, spin.y * time, spin.z * time)
      dummy.updateMatrix()
      rain.setMatrixAt(index, dummy.matrix)
    })
    rain.instanceMatrix.needsUpdate = true
    rain.visible = falling
  }

  function drawScreens() {
    if (time - lastScreenDraw < 1 / 20 && lastScreenDraw >= 0) return
    lastScreenDraw = time
    for (const { id, context, texture, glow } of monitors) {
      drawScreen(context, id, time, id === focused, state)
      texture.needsUpdate = true
      glow.intensity = (id === focused ? 6 : 2.4) + Math.sin(time * 13 + id.length) * 0.15
    }
    for (let index = 0; index < leds.count; index += 1) {
      const on = Math.sin(time * (1 + (index % 5)) + index * 12.9) > -0.1
      const color = index % 11 === 0 ? '#ff9d47' : '#35ff9a'
      leds.setColorAt(index, ledColor.set(on ? color : '#12251d'))
    }
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true
  }

  function updateMonkey(delta: number) {
    let yaw = pointer.x * 0.55
    let pitch = -pointer.y * 0.3
    if (focused) {
      const { position } = monitorFor(focused).group
      yaw = THREE.MathUtils.clamp(position.x * 0.32, -0.75, 0.75)
      pitch = THREE.MathUtils.clamp((1.8 - position.y) * 0.3, -0.45, 0.3)
    }
    monkey.update(time, delta, yaw, pitch, time < excitedUntil)
  }

  function render(delta: number) {
    drawScreens()
    // Reduced motion keeps the pose still, but the monkey still looks at the chosen monitor.
    updateMonkey(options.reducedMotion ? 1 : delta)
    updateRain(delta)
    moveCamera(delta)
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    if (!flight) reportLayout()
    renderer.render(scene, camera)
  }

  function redraw() {
    lastScreenDraw = -1
    render(0)
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    const delta = Math.min(0.05, (now - lastFrame) / 1000)
    lastFrame = now
    if (!visible) return
    time += delta
    render(delta)
  }

  // Stop drawing while the scene is scrolled out of view.
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true
  })
  visibility.observe(canvas)
  const resizer = new ResizeObserver(resize)
  resizer.observe(canvas)

  resize()
  if (!options.reducedMotion) frame = requestAnimationFrame(tick)

  return {
    /** Pointer position from -1 to 1 across the scene. */
    setPointer(x: number, y: number) {
      if (!options.reducedMotion) pointer.set(x, y)
    },

    setFocus(id: ToolId | null) {
      focused = id
      if (options.reducedMotion) redraw()
    },

    setDeals(deals: ScreenState['deals']) {
      state.deals = deals
      if (options.reducedMotion) redraw()
    },

    /** Rolls these dice on the monitor, with a banana shower. */
    showDice(dice: Dice, rollSeconds: number) {
      state.dice = dice
      if (options.reducedMotion) {
        redraw()
        return
      }
      state.rollingUntil = time + rollSeconds
      excitedUntil = time + 2.2
      rain.visible = true
      for (const { position, velocity, spin } of drops) {
        position.set((Math.random() - 0.5) * 7, 6 + Math.random() * 5, 0.6 + Math.random() * 1.4)
        velocity.set((Math.random() - 0.5) * 1.2, -1, 0)
        spin.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
      }
    },

    /** Starts at a monitor and pulls back to the desk. */
    flyFrom(id: ToolId) {
      if (options.reducedMotion) return
      flight = { id, progress: 1, direction: -1, from: home.clone() }
      render(0)
    },

    /** Flies the camera into a monitor. */
    flyTo(id: ToolId) {
      focused = id
      excitedUntil = time + 5
      return new Promise<void>((done) => {
        flight = { id, progress: 0, direction: 1, from: camera.position.clone(), done }
      })
    },

    dispose() {
      cancelAnimationFrame(frame)
      visibility.disconnect()
      resizer.disconnect()
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return
        object.geometry.dispose()
        for (const surface of [object.material].flat()) {
          surface.map?.dispose()
          surface.dispose()
        }
        if (object instanceof THREE.InstancedMesh) object.dispose()
      })
      renderer.dispose()
    },
  }
}

export type MissionControl = ReturnType<typeof createMissionControl>

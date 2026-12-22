import * as THREE from 'three'

const FUR = '#7a4a2b'
const SKIN = '#e8b98d'
const HOODIE = '#1f6f68'
const DARK = '#15191f'

const material = (color: string, roughness = 0.8) =>
  new THREE.MeshStandardMaterial({ color, roughness })

type Vector = [number, number, number]

function tube(points: Vector[], radius: number, surface: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)))
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 10), surface)
}

/** Builds the monkey sitting on the desk, facing the camera. */
export function createMonkey() {
  const fur = material(FUR)
  const skin = material(SKIN, 0.7)
  const hoodie = material(HOODIE, 0.95)
  const dark = material(DARK, 0.5)
  const white = material('#ffffff', 0.25)
  const orange = material('#f4a460', 0.4)

  const ball = (
    parent: THREE.Object3D,
    surface: THREE.Material,
    radius: number,
    position: Vector,
    scale: Vector = [1, 1, 1],
  ) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), surface)
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    parent.add(mesh)
    return mesh
  }

  const root = new THREE.Group()

  // Body, hood and drawstrings
  ball(root, hoodie, 0.64, [0, 0.66, 0], [1, 1.15, 0.86])
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.15, 14, 32), hoodie)
  hood.position.set(0, 1.22, 0)
  hood.rotation.x = Math.PI / 2 - 0.15
  root.add(hood)
  for (const side of [-1, 1]) {
    root.add(
      tube(
        [
          [side * 0.13, 1.16, 0.46],
          [side * 0.15, 0.98, 0.55],
          [side * 0.14, 0.8, 0.57],
        ],
        0.018,
        white,
      ),
    )
    // Crossed-over legs with the soles showing
    root.add(
      tube(
        [
          [side * 0.3, 0.2, 0.1],
          [side * 0.75, 0.24, 0.3],
          [side * 0.78, 0.2, 0.62],
        ],
        0.15,
        fur,
      ),
    )
    ball(root, skin, 0.2, [side * 0.78, 0.23, 0.74], [0.85, 1.15, 0.5])
    for (const toe of [-1, 0, 1]) {
      ball(root, skin, 0.062, [side * 0.78 + toe * 0.1, 0.45 - Math.abs(toe) * 0.03, 0.76])
    }
  }

  const tail = tube(
    [
      [0, 0.25, -0.4],
      [0.75, 0.15, -0.55],
      [1.08, 0.75, -0.6],
      [0.98, 1.35, -0.6],
      [0.76, 1.3, -0.6],
      [0.82, 1.1, -0.6],
    ],
    0.065,
    fur,
  )
  root.add(tail)

  // Arms pivot at the shoulder. At rest the hands reach the keyboard.
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group()
    arm.position.set(side * 0.52, 1.02, 0.05)
    arm.add(
      tube(
        [
          [0, 0, 0],
          [side * 0.26, -0.42, 0.22],
          [side * 0.02, -0.72, 0.66],
        ],
        0.14,
        hoodie,
      ),
    )
    ball(arm, hoodie, 0.17, [0, 0, 0])
    ball(arm, fur, 0.15, [side * -0.03, -0.75, 0.75], [1, 0.75, 1.1])
    for (const finger of [-1, 0, 1]) {
      ball(arm, skin, 0.05, [side * -0.03 + finger * 0.09, -0.79, 0.89])
    }
    root.add(arm)
    return arm
  })

  // Head
  const head = new THREE.Group()
  head.position.set(0, 1.74, 0.08)
  root.add(head)
  ball(head, fur, 0.62, [0, 0, 0], [1.05, 0.96, 0.92])
  const muzzle = ball(head, skin, 0.36, [0, -0.22, 0.38], [1.16, 0.78, 0.82])

  const eyes: THREE.Group[] = []
  const brows: THREE.Mesh[] = []
  for (const side of [-1, 1]) {
    ball(head, skin, 0.3, [side * 0.19, 0.09, 0.34], [1, 1.12, 0.8])

    const eye = new THREE.Group()
    eye.position.set(side * 0.19, 0.12, 0.5)
    ball(eye, white, 0.14, [0, 0, 0])
    ball(eye, dark, 0.085, [0, 0, 0.075])
    ball(eye, white, 0.026, [0.035, 0.045, 0.148])
    head.add(eye)
    eyes.push(eye)

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.16, 6, 10), material('#3e2413'))
    brow.position.set(side * 0.2, 0.33, 0.54)
    brow.rotation.z = Math.PI / 2 - side * 0.15
    head.add(brow)
    brows.push(brow)

    ball(head, fur, 0.25, [side * 0.76, 0.16, -0.05], [1, 1.05, 0.4])
    ball(head, skin, 0.16, [side * 0.77, 0.16, 0.02], [1, 1.05, 0.35])
    ball(head, dark, 0.025, [side * 0.055, -0.11, 0.652])

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.13, 28), dark)
    cup.rotation.z = Math.PI / 2
    cup.position.set(side * 0.68, -0.1, 0.06)
    const cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 10, 28), orange)
    cupRing.rotation.y = Math.PI / 2
    cupRing.position.set(side * 0.75, -0.1, 0.06)
    head.add(cup, cupRing)
  }

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.017, 8, 24, Math.PI), dark)
  smile.position.set(0, -0.23, 0.655)
  smile.rotation.set(0.25, 0, Math.PI)
  const openMouth = ball(head, material('#5b1f1f'), 0.13, [0, -0.3, 0.6], [1, 0.9, 0.55])
  head.add(smile)

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 12, 40, Math.PI), dark)
  band.position.set(0, -0.04, 0.02)
  head.add(band)
  head.add(
    tube(
      [
        [-0.7, -0.2, 0.1],
        [-0.6, -0.42, 0.45],
        [-0.28, -0.42, 0.74],
      ],
      0.02,
      dark,
    ),
  )
  ball(head, dark, 0.05, [-0.26, -0.42, 0.75])
  for (const lean of [-0.4, 0, 0.4]) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 10), fur)
    tuft.position.set(lean * 0.28, 0.62, 0.2)
    tuft.rotation.set(0.35, 0, -lean)
    head.add(tuft)
  }

  root.traverse((object) => {
    object.castShadow = true
    object.receiveShadow = true
  })
  muzzle.castShadow = false

  let excitement = 0

  /** Yaw and pitch say where to look, in radians. */
  function update(time: number, delta: number, yaw: number, pitch: number, excited: boolean) {
    const ease = 1 - Math.exp(-delta * 9)
    excitement += ((excited ? 1 : 0) - excitement) * ease

    root.position.y = Math.abs(Math.sin(time * 9)) * 0.16 * excitement
    root.scale.y = 1 + Math.sin(time * 2) * 0.008

    head.rotation.y += (yaw - head.rotation.y) * ease
    head.rotation.x += (pitch - head.rotation.x) * ease
    head.rotation.z = Math.sin(time * 1.3) * 0.03 + Math.sin(time * 14) * 0.05 * excitement

    const blinking = time % 3.7 < 0.13
    for (const eye of eyes) {
      eye.rotation.set(pitch * 0.5, yaw * 0.5, 0)
      eye.scale.y = blinking ? 0.08 : 1 + excitement * 0.12
    }
    for (const brow of brows) brow.position.y = 0.33 + excitement * 0.06

    arms.forEach((arm, index) => {
      const typing = Math.max(0, Math.sin(time * 11 + index * 2.4)) * 0.07 * (1 - excitement)
      arm.rotation.x = -typing - excitement * (2 + Math.sin(time * 16 + index) * 0.2)
      arm.rotation.z = (index ? 1 : -1) * 0.6 * excitement
    })

    smile.visible = excitement < 0.4
    openMouth.visible = !smile.visible
    tail.rotation.z = Math.sin(time * 1.7) * 0.06
  }

  return { root, update }
}

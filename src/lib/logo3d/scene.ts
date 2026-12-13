import {
  AmbientLight,
  Box3,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { cleanOutline, type Point } from './outline'

/**
 * Interactive 3D version of the duck logo, built with plain three.js.
 *
 * The flat, multi-colour `public/LogoDark.svg` is extruded path by path: front
 * and back caps keep the exact flat logo colours (unlit), while the extruded
 * sides are lit and darker, so the pixel-art face stays crisp and the depth
 * reads only when the logo turns. Loaded lazily (see `HeroLogo`), never on the
 * critical path.
 */

/** Extrusion depth and bevel, in SVG units (the duck is ~840 × 500 units). */
const DEPTH = 46
const BEVEL = { bevelEnabled: true, bevelThickness: 5, bevelSize: 3, bevelSegments: 3 } as const
/** Normals are smoothed across faces meeting at less than this angle. */
const CREASE_ANGLE = MathUtils.degToRad(50)

const toVector = (p: Point) => new Vector2(p.x, p.y)

/** Pointer tilt limits (radians) and the drag-to-spin feel. */
const TILT_Y = MathUtils.degToRad(28)
const TILT_X = MathUtils.degToRad(16)
const DRAG_SPIN = 0.012 // radians per CSS pixel
const SPIN_FRICTION = 0.94 // velocity kept per 60fps frame after release
const FOLLOW = 7 // critically-damped-ish follow rate, per second

/** Idle motion: a slow sway and float so the logo reads as an object. */
const IDLE_SWAY = MathUtils.degToRad(7)
const IDLE_FLOAT = 0.018 // fraction of the logo height
const IDLE_PERIOD = 6 // seconds

/** Intro: the logo turns in from the side and grows to rest. */
const INTRO_TURN = MathUtils.degToRad(-110)
const INTRO_SECONDS = 1.1

const CAMERA_FOV = 30
/** Fraction of the canvas width the logo fills at rest (the rest is tilt room). */
const FILL = 0.74

export type LogoScene = {
  /** Pointer position over the stage, normalised to -1..1 on each axis, or null when it leaves. */
  setPointer(x: number | null, y?: number): void
  /** Horizontal drag delta in CSS pixels (spins the logo around its vertical axis). */
  drag(dx: number): void
  /** Release a drag: the spin keeps its momentum, then eases back to the front. */
  release(): void
  /** Play the turn-in entrance (the welcome intro calls this). */
  playIntro(): void
  setSize(width: number, height: number): void
  /** Start or stop the render loop (pause it while off-screen or hidden). */
  setActive(active: boolean): void
  dispose(): void
}

function darken(hex: string, amount: number): Color {
  const color = new Color(hex)
  const hsl = { h: 0, s: 0, l: 0 }
  color.getHSL(hsl)
  return color.setHSL(hsl.h, hsl.s, hsl.l * amount)
}

function easeOutBack(t: number): number {
  const c1 = 1.2
  const c3 = c1 + 1
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
}

/** Approach `target` with an exponential, frame-rate independent follow. */
function follow(current: number, target: number, dt: number, rate = FOLLOW): number {
  return target + (current - target) * Math.exp(-rate * dt)
}

/**
 * Build the scene on `canvas` from the SVG markup. Throws if WebGL is
 * unavailable, so the caller can keep the 2D logo.
 */
export function createLogoScene(canvas: HTMLCanvasElement, svgMarkup: string, onFirstFrame?: () => void): LogoScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  const camera = new PerspectiveCamera(CAMERA_FOV, 1, 1, 20000)

  scene.add(new AmbientLight(0xffffff, 1.1))
  const key = new DirectionalLight(0xffffff, 2.2)
  key.position.set(-0.6, 1, 1.2)
  scene.add(key)
  const rim = new DirectionalLight(0xbfefff, 1.2)
  rim.position.set(1, -0.4, -0.8)
  scene.add(rim)

  // ---- Geometry ---------------------------------------------------------
  const data = new SVGLoader().parse(svgMarkup)
  const logo = new Group()
  const materials = new Map<string, [Material, Material]>()
  const disposables: { dispose(): void }[] = []

  for (const path of data.paths) {
    const fill = (path.userData as { style?: { fill?: string } } | undefined)?.style?.fill
    if (!fill || fill === 'none') continue
    let pair = materials.get(fill)
    if (!pair) {
      const cap = new MeshBasicMaterial({ color: new Color(fill) })
      const side = new MeshStandardMaterial({ color: darken(fill, 0.55), roughness: 0.55, metalness: 0.15 })
      pair = [cap, side]
      materials.set(fill, pair)
      disposables.push(cap, side)
    }
    for (const traced of path.toShapes()) {
      // The traced outline is full of pixel steps: rebuild it smooth.
      const { shape: outline, holes } = traced.extractPoints(1)
      const shape = new Shape(cleanOutline(outline).map(toVector))
      for (const hole of holes) shape.holes.push(new Path(cleanOutline(hole).map(toVector)))
      // Smooth shading along the rounded sides; real edges (cap rim) stay crisp.
      const geometry = toCreasedNormals(
        new ExtrudeGeometry(shape, { depth: DEPTH, curveSegments: 1, ...BEVEL }),
        CREASE_ANGLE
      )
      disposables.push(geometry)
      // ExtrudeGeometry groups: 0 = caps, 1 = sides.
      logo.add(new Mesh(geometry, pair))
    }
  }

  // SVG's y axis points down: flip it, then centre the logo on the origin.
  logo.scale.set(1, -1, 1)
  const bounds = new Box3().setFromObject(logo)
  const center = bounds.getCenter(new Vector3())
  const size = bounds.getSize(new Vector3())
  logo.position.sub(center)

  const pivot = new Group() // rotations happen around the logo's centre
  pivot.add(logo)
  scene.add(pivot)

  // ---- Interaction state -------------------------------------------------
  let pointer: { x: number; y: number } | null = null
  let dragging = false
  let spin = 0 // accumulated drag rotation around Y
  let spinVelocity = 0
  let tiltX = 0
  let tiltY = 0
  let introStart = -1
  let elapsed = 0
  let width = 1
  let height = 1

  function fitCamera() {
    camera.aspect = width / height
    // Distance at which the logo's width fills FILL of the view width.
    const vFov = MathUtils.degToRad(CAMERA_FOV)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect)
    const fitWidth = size.x / FILL / (2 * Math.tan(hFov / 2))
    const fitHeight = size.y / FILL / (2 * Math.tan(vFov / 2))
    camera.position.set(0, 0, Math.max(fitWidth, fitHeight) + DEPTH)
    camera.near = camera.position.z / 10
    camera.far = camera.position.z * 10
    camera.updateProjectionMatrix()
  }

  // ---- Loop ---------------------------------------------------------------
  let frame = 0
  let last = 0
  let active = false
  let firstFrameSent = false

  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60
    last = now
    elapsed += dt

    // Drag momentum decays, then the spin eases back to the nearest front face.
    if (!dragging) {
      spin += spinVelocity
      spinVelocity *= Math.pow(SPIN_FRICTION, dt * 60)
      if (Math.abs(spinVelocity) < 0.0005) {
        spinVelocity = 0
        const front = Math.round(spin / (Math.PI * 2)) * Math.PI * 2
        spin = follow(spin, front, dt, 3)
      }
    }

    const sway = Math.sin((elapsed / IDLE_PERIOD) * Math.PI * 2) * IDLE_SWAY
    const targetY = pointer ? pointer.x * TILT_Y : sway
    const targetX = pointer ? -pointer.y * TILT_X : 0
    tiltY = follow(tiltY, targetY, dt)
    tiltX = follow(tiltX, targetX, dt)

    let introTurn = 0
    let introScale = 1
    if (introStart >= 0) {
      const t = Math.min((elapsed - introStart) / INTRO_SECONDS, 1)
      const eased = easeOutBack(t)
      introTurn = INTRO_TURN * (1 - eased)
      introScale = 0.55 + 0.45 * eased
      if (t >= 1) introStart = -1
    }

    pivot.rotation.set(tiltX, tiltY + spin + introTurn, 0)
    pivot.scale.setScalar(introScale)
    pivot.position.y = Math.sin((elapsed / IDLE_PERIOD) * Math.PI * 4) * IDLE_FLOAT * size.y

    renderer.render(scene, camera)
    if (!firstFrameSent) {
      firstFrameSent = true
      onFirstFrame?.()
    }
  }

  return {
    setPointer(x, y = 0) {
      pointer = x === null ? null : { x: MathUtils.clamp(x, -1, 1), y: MathUtils.clamp(y, -1, 1) }
    },
    drag(dx) {
      dragging = true
      spin += dx * DRAG_SPIN
      spinVelocity = dx * DRAG_SPIN
    },
    release() {
      dragging = false
    },
    playIntro() {
      introStart = elapsed
    },
    setSize(w, h) {
      width = Math.max(1, Math.round(w))
      height = Math.max(1, Math.round(h))
      renderer.setSize(width, height, false)
      fitCamera()
      if (!active) renderer.render(scene, camera)
    },
    setActive(next) {
      if (next === active) return
      active = next
      if (active) {
        last = 0
        frame = requestAnimationFrame(tick)
      } else {
        cancelAnimationFrame(frame)
      }
    },
    dispose() {
      cancelAnimationFrame(frame)
      active = false
      for (const item of disposables) item.dispose()
      renderer.dispose()
    },
  }
}

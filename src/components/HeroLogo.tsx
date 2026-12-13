import { useEffect, useRef, useState, type PointerEvent } from 'react'
import TiltCard from './TiltCard'
import type { LogoScene } from '../lib/logo3d/scene'

/** Vector source extruded into 3D (the same artwork as `logo-mark-lg.webp`). */
export const LOGO_SVG_URL = '/LogoDark.svg'

/** Pixels of pointer travel before a press counts as a drag (keeps taps as taps). */
const DRAG_THRESHOLD = 4

type Props = {
  /** Accessible name of the logo (the canvas itself is decorative). */
  label: string
  className?: string
  /** Play the 3D turn-in when the scene becomes ready (welcome intro). */
  playIntro?: boolean
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function supportsWebGL(): boolean {
  try {
    const probe = document.createElement('canvas')
    return !!(probe.getContext('webgl2') ?? probe.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Hero logo. The prerendered HTML (and no-JS, reduced-motion or no-WebGL
 * visitors) always gets the 2D image inside the CSS `TiltCard`; on capable
 * clients a lazily-loaded three.js scene (`src/lib/logo3d/scene.ts`) takes over
 * once its first frame is drawn, cross-fading over the image. The image keeps
 * reserving the layout box, so the swap never shifts the page.
 *
 * The 3D logo tilts toward the pointer, can be dragged to spin (with momentum,
 * easing back to the front), and sways gently when idle. Its render loop only
 * runs while it is on screen and the tab is visible.
 */
function HeroLogo({ label, className = '', playIntro = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<LogoScene | null>(null)
  const playIntroRef = useRef(playIntro)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    playIntroRef.current = playIntro
  }, [playIntro])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || prefersReducedMotion() || !supportsWebGL()) return

    let cancelled = false
    let cleanup = () => {}

    Promise.all([
      import('../lib/logo3d/scene'),
      fetch(LOGO_SVG_URL).then((res) => (res.ok ? res.text() : Promise.reject())),
    ])
      .then(([{ createLogoScene }, svg]) => {
        if (cancelled) return
        const scene = createLogoScene(canvas, svg, () => {
          if (!cancelled) setReady(true)
        })
        sceneRef.current = scene
        if (playIntroRef.current) scene.playIntro()

        const resize = new ResizeObserver(([entry]) => {
          const { width, height } = entry.contentRect
          scene.setSize(width, height)
        })
        resize.observe(canvas)

        let onScreen = true
        const sync = () => scene.setActive(onScreen && document.visibilityState === 'visible')
        const visibility = new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting
          sync()
        })
        visibility.observe(canvas)
        document.addEventListener('visibilitychange', sync)

        // A lost context (GPU reset, too many contexts) falls back to the 2D logo.
        const onLost = () => setReady(false)
        canvas.addEventListener('webglcontextlost', onLost)

        sync()
        cleanup = () => {
          resize.disconnect()
          visibility.disconnect()
          document.removeEventListener('visibilitychange', sync)
          canvas.removeEventListener('webglcontextlost', onLost)
          scene.dispose()
          sceneRef.current = null
        }
      })
      .catch(() => {
        // No module, no SVG or no WebGL context: the 2D logo simply stays.
      })

    return () => {
      cancelled = true
      cleanup()
    }
  }, [])

  // ---- Pointer: tilt on hover, drag to spin ----------------------------------
  const press = useRef<{ x: number; lastX: number; dragging: boolean } | null>(null)

  const toLocal = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current
    if (!scene) return
    const { x, y } = toLocal(event)
    if (event.pointerType === 'mouse') scene.setPointer(x, y)

    const current = press.current
    if (!current) return
    if (!current.dragging && Math.abs(event.clientX - current.x) > DRAG_THRESHOLD) {
      current.dragging = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
    }
    if (current.dragging) {
      scene.drag(event.clientX - current.lastX)
      current.lastX = event.clientX
    }
  }

  const endPress = () => {
    if (press.current?.dragging) sceneRef.current?.release()
    press.current = null
  }

  return (
    // The slot keeps the logo's box (aspect ratio of logo-mark-lg.webp) even
    // while the welcome intro lifts the stage out to the centre of the screen.
    <div data-intro-slot className={`relative aspect-[872/535] ${className}`}>
      <div data-intro-stage className="absolute inset-0">
        <TiltCard
          className={`transition-opacity duration-(--motion-duration-slow) ease-out-quart ${ready ? 'opacity-0' : ''}`}
        >
          <span role="img" aria-label={label} className="block">
            <img
              src="/logo-mark-lg.webp"
              alt=""
              aria-hidden="true"
              width={872}
              height={535}
              loading="eager"
              fetchPriority="high"
              draggable={false}
              className="h-auto w-full select-none"
            />
          </span>
        </TiltCard>
        {/* Overscanned so tilts and spins never clip at the box edges. Touch
          keeps vertical scrolling (`touch-action: pan-y`); horizontal drags spin. */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-testid="hero-logo-3d"
          onPointerMove={onPointerMove}
          onPointerDown={(event) => {
            press.current = {
              x: event.clientX,
              lastX: event.clientX,
              dragging: false,
            }
          }}
          onPointerUp={endPress}
          onPointerCancel={endPress}
        onLostPointerCapture={endPress}
          onPointerLeave={() => {
            sceneRef.current?.setPointer(null)
            endPress()
          }}
          className={`absolute -inset-[18%] h-[136%] w-[136%] touch-pan-y transition-opacity duration-(--motion-duration-slow) ease-out-quart ${
            ready ? 'cursor-grab opacity-100 active:cursor-grabbing' : 'pointer-events-none opacity-0'
          }`}
        />
      </div>
    </div>
  )
}

export default HeroLogo

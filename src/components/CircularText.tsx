import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { cancelFrame, frame, m, useMotionValue, useReducedMotion, useSpring, type FrameData } from 'framer-motion'
import { ArrowUpRight01Icon, Globe02Icon } from '@hugeicons/core-free-icons'

export type HoverMode = 'slowDown' | 'speedUp' | 'pause' | 'goBonkers'
export type SpinDirection = 'clockwise' | 'counterclockwise'
export type CircularTextPreset = 'badge' | 'stamp' | 'orbit' | 'bonkers'
export type CircularTextCenter = 'none' | 'arrow' | 'star' | 'globe'

export interface CircularTextProps {
  text: string
  preset?: CircularTextPreset
  spinDuration?: number
  onHover?: HoverMode
  direction?: SpinDirection
  size?: number
  fontSize?: number
  fontWeight?: number
  letterSpacing?: number
  color?: string
  startAngle?: number
  fill?: boolean
  repeat?: number
  ring?: boolean
  ringColor?: string
  tilt?: number
  hoverTilt?: number
  draggable?: boolean
  center?: CircularTextCenter
  children?: ReactNode
  className?: string
}

interface ResolvedSettings {
  spinDuration: number
  onHover: HoverMode
  direction: SpinDirection
  size: number
  fontSize: number
  fontWeight: number
  letterSpacing: number
  color: string
  startAngle: number
  fill: boolean
  repeat: number
  ring: boolean
  ringColor: string
  tilt: number
  hoverTilt: number
  draggable: boolean
  center: CircularTextCenter
}

interface SpinState {
  dragging: boolean
  hovering: boolean
  fling: number
  cruise: number
  angle: number | null
  travel: number
  samples: [number, number][]
}

type IconData = readonly (readonly [string, { readonly [key: string]: string | number }])[]

const BASE_DEFAULTS: ResolvedSettings = {
  spinDuration: 20,
  onHover: 'speedUp',
  direction: 'clockwise',
  size: 200,
  fontSize: 24,
  fontWeight: 900,
  letterSpacing: 0,
  color: '',
  startAngle: 0,
  fill: true,
  repeat: 1,
  ring: false,
  ringColor: '',
  tilt: 0,
  hoverTilt: 0,
  draggable: false,
  center: 'none',
}

const BADGE_PRESET: ResolvedSettings = {
  ...BASE_DEFAULTS,
  draggable: true,
  hoverTilt: 20,
  center: 'arrow',
}

const PRESETS: Record<CircularTextPreset, ResolvedSettings> = {
  badge: BADGE_PRESET,
  stamp: {
    ...BADGE_PRESET,
    color: '#e5484d',
    onHover: 'slowDown',
    direction: 'counterclockwise',
    spinDuration: 30,
    hoverTilt: 12,
    center: 'star',
    size: 220,
    fontSize: 17,
    fontWeight: 700,
    letterSpacing: 0.02,
    repeat: 2,
    fill: false,
    ring: true,
  },
  orbit: {
    ...BADGE_PRESET,
    onHover: 'slowDown',
    spinDuration: 40,
    hoverTilt: 10,
    tilt: 58,
    center: 'globe',
    size: 300,
    fontSize: 19,
    fontWeight: 700,
    letterSpacing: 0.02,
    repeat: 3,
    fill: false,
  },
  bonkers: {
    ...BADGE_PRESET,
    onHover: 'goBonkers',
    spinDuration: 8,
    hoverTilt: 30,
    center: 'none',
    size: 240,
    fontSize: 26,
    fontWeight: 900,
    letterSpacing: 0.02,
    repeat: 4,
    fill: false,
  },
}

const HOVER_SPEED: Record<HoverMode, number> = { slowDown: 0.5, speedUp: 4, pause: 0, goBonkers: 20 }
const MAX_FLING = 1440
const LETTER_EASE = 'transition-transform duration-500 ease-[cubic-bezier(0,0,0,1)] motion-reduce:transition-none'

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v)

function renderHugeicon(icon: IconData, iconSize: number, strokeWidth: number): ReactNode {
  return (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {icon.map(([tag, attrs]) => {
        const key = String(attrs.key)
        if (tag === 'circle') {
          return (
            <circle
              key={key}
              cx={attrs.cx}
              cy={attrs.cy}
              r={attrs.r}
              stroke="currentColor"
              strokeWidth={strokeWidth}
            />
          )
        }
        return (
          <path
            key={key}
            d={String(attrs.d)}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap={attrs.strokeLinecap as 'round' | 'butt' | 'square' | undefined}
            strokeLinejoin={attrs.strokeLinejoin as 'round' | 'miter' | 'bevel' | undefined}
          />
        )
      })}
    </svg>
  )
}

function renderCenterIcon(center: CircularTextCenter, size: number): ReactNode {
  if (center === 'arrow') return renderHugeicon(ArrowUpRight01Icon, size * 0.3, 1.6)
  if (center === 'star') {
    return (
      <svg width={size * 0.22} height={size * 0.22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.6l2.83 5.95 6.53.8-4.8 4.5 1.24 6.47L12 17.13l-5.8 3.19 1.24-6.47-4.8-4.5 6.53-.8z" />
      </svg>
    )
  }
  if (center === 'globe') return renderHugeicon(Globe02Icon, size * 0.22, 1.4)
  return null
}

/**
 * Circular spinning text badge ported from ReactBits (`CircularText-TS-TW`)
 * and adapted for Framer Motion 12 `LazyMotion strict` (`m.*`), SSR prerender
 * safety, `prefers-reduced-motion`, decorative accessibility (`aria-hidden`),
 * and scroll-safe touch interaction (`touch-action: pan-y`).
 */
function CircularText(props: CircularTextProps) {
  const { text, preset, children, className = '' } = props
  const base = preset ? PRESETS[preset] : BASE_DEFAULTS

  const spinDuration = props.spinDuration ?? base.spinDuration
  const onHover = props.onHover ?? base.onHover
  const direction = props.direction ?? base.direction
  const size = props.size ?? base.size
  const fontSize = props.fontSize ?? base.fontSize
  const fontWeight = props.fontWeight ?? base.fontWeight
  const letterSpacing = props.letterSpacing ?? base.letterSpacing
  const color = props.color ?? base.color
  const startAngle = props.startAngle ?? base.startAngle
  const fill = props.fill ?? base.fill
  const repeat = props.repeat ?? base.repeat
  const ring = props.ring ?? base.ring
  const ringColor = props.ringColor ?? base.ringColor
  const tilt = props.tilt ?? base.tilt
  const hoverTilt = props.hoverTilt ?? base.hoverTilt
  const draggable = props.draggable ?? base.draggable
  const center = props.center ?? base.center

  const rootRef = useRef<HTMLDivElement>(null)
  const glyphRefs = useRef<(HTMLSpanElement | null)[]>([])
  const stateRef = useRef<SpinState>({
    dragging: false,
    hovering: false,
    fling: 0,
    cruise: 0,
    angle: null,
    travel: 0,
    samples: [],
  })

  const [advances, setAdvances] = useState<number[] | null>(null)
  const [settled, setSettled] = useState(false)
  const [dragging, setDragging] = useState(false)
  const reduceMotion = useReducedMotion()

  const rotation = useMotionValue(0)
  const staticTilt = useMotionValue(0)
  const speed = useSpring(1, { stiffness: 60, damping: 18 })
  const scale = useSpring(1, { stiffness: 300, damping: 20 })
  const tiltX = useSpring(0, { stiffness: 150, damping: 18 })
  const tiltY = useSpring(0, { stiffness: 150, damping: 18 })

  const glyphs = useMemo(() => Array.from(text ?? ''), [text])
  const copies = Math.max(1, Math.round(repeat) || 1)
  const letters = useMemo(() => Array.from({ length: copies }, () => glyphs).flat(), [glyphs, copies])

  const angles = useMemo(() => {
    const count = glyphs.length
    if (!count) return []
    if (fill) return letters.map((_, i) => startAngle + (360 / letters.length) * i)
    const known = advances && advances.length === count ? advances : null
    const toDegrees = 180 / (Math.PI * Math.max(size / 2 - fontSize * 0.6, 1))
    const arcs = glyphs.map((glyph, i) => {
      const width = known ? known[i] : fontSize * (glyph === ' ' ? 0.3 : 0.6)
      return Math.max(0, width + letterSpacing * fontSize) * toDegrees
    })
    const span = arcs.reduce((sum, arc) => sum + arc, 0)
    const fit = span > 0 ? Math.min(1, 360 / (span * copies)) : 1
    const result: number[] = []
    for (let copy = 0; copy < copies; copy += 1) {
      let cursor = startAngle + (360 / copies) * copy - (arcs[0] * fit) / 2
      for (let i = 0; i < count; i += 1) {
        const arc = arcs[i] * fit
        result.push(cursor + arc / 2)
        cursor += arc
      }
    }
    return result
  }, [glyphs, letters, copies, fill, startAngle, size, fontSize, letterSpacing, advances])

  useEffect(() => {
    if (fill) return undefined
    let alive = true
    const measure = () => {
      if (!alive) return
      const widths = glyphs.map((_, i) => glyphRefs.current[i]?.offsetWidth ?? 0)
      setAdvances((prev) =>
        prev && prev.length === widths.length && prev.every((width, i) => width === widths[i]) ? prev : widths,
      )
    }
    const frameId = requestAnimationFrame(measure)
    document.fonts?.ready.then(measure).catch(() => {})
    return () => {
      alive = false
      cancelAnimationFrame(frameId)
    }
  }, [fill, glyphs, fontSize, fontWeight, className])

  useEffect(() => {
    const id = requestAnimationFrame(() => setSettled(true))
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    staticTilt.set(reduceMotion ? 0 : tilt)
  }, [tilt, reduceMotion, staticTilt])

  useEffect(() => {
    const root = rootRef.current
    const state = stateRef.current
    const turn = direction === 'counterclockwise' ? -1 : 1
    state.cruise = spinDuration > 0 && !reduceMotion ? (360 / spinDuration) * turn : 0
    if (!root || reduceMotion || typeof IntersectionObserver === 'undefined') return undefined

    const spin = ({ delta }: FrameData) => {
      if (state.dragging) return
      const dt = Math.min(delta, 100) / 1000
      state.fling *= Math.exp(-dt / 0.7)
      if (Math.abs(state.fling) < 1) state.fling = 0
      const velocity = state.cruise * speed.get() + state.fling
      if (velocity) rotation.set((rotation.get() + velocity * dt) % 360)
    }

    let running = false
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === running) return
      running = entry.isIntersecting
      if (running) frame.update(spin, true)
      else cancelFrame(spin)
    })
    observer.observe(root)

    return () => {
      observer.disconnect()
      cancelFrame(spin)
    }
  }, [spinDuration, direction, reduceMotion, rotation, speed])

  useEffect(() => {
    if (hoverTilt && !reduceMotion) return
    tiltX.set(0)
    tiltY.set(0)
  }, [hoverTilt, reduceMotion, tiltX, tiltY])

  const applyScale = () => {
    if (reduceMotion) {
      scale.set(1)
      return
    }
    const state = stateRef.current
    const bonkers = state.hovering && onHover === 'goBonkers'
    scale.set((bonkers ? 0.8 : 1) * (state.dragging ? 0.96 : 1))
  }

  const pointerAngle = (e: PointerEvent<HTMLDivElement>): number | null => {
    const root = rootRef.current
    if (!root) return null
    const rect = root.getBoundingClientRect()
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    if (Math.hypot(dx, dy) < rect.width * 0.06) return null
    return (Math.atan2(dy, dx) * 180) / Math.PI
  }

  const handleEnter = () => {
    stateRef.current.hovering = true
    if (onHover && !reduceMotion) speed.set(HOVER_SPEED[onHover] ?? 1)
    applyScale()
  }

  const handleLeave = () => {
    stateRef.current.hovering = false
    speed.set(1)
    tiltX.set(0)
    tiltY.set(0)
    applyScale()
  }

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const state = stateRef.current
    const root = rootRef.current
    if (!root) return

    if (state.dragging && !reduceMotion) {
      const angle = pointerAngle(e)
      if (angle !== null) {
        if (state.angle !== null) {
          let delta = angle - state.angle
          if (delta > 180) delta -= 360
          if (delta < -180) delta += 360
          state.travel += delta
          rotation.set((rotation.get() + delta) % 360)
          state.samples.push([e.timeStamp, state.travel])
          while (state.samples.length > 2 && e.timeStamp - state.samples[0][0] > 100) state.samples.shift()
        }
        state.angle = angle
      }
    }

    if (!hoverTilt || reduceMotion || e.pointerType === 'touch') return
    const rect = root.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1)
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1)
    tiltX.set(-ny * hoverTilt)
    tiltY.set(nx * hoverTilt)
  }

  const handleDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggable || reduceMotion || (e.pointerType === 'mouse' && e.button !== 0)) return
    const state = stateRef.current
    state.dragging = true
    state.fling = 0
    state.angle = pointerAngle(e)
    state.travel = 0
    state.samples = [[e.timeStamp, 0]]
    // Avoid pointer capture on touch so vertical page scrolling via touch-action: pan-y can take over cleanly.
    if (e.pointerType !== 'touch') {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    setDragging(true)
    applyScale()
  }

  const handleUp = (e: PointerEvent<HTMLDivElement>) => {
    const state = stateRef.current
    if (!state.dragging) return
    state.dragging = false
    setDragging(false)
    applyScale()
    const [startTime, startTravel] = state.samples[0]
    const lastTime = state.samples[state.samples.length - 1][0]
    const elapsed = e.timeStamp - startTime
    const velocity = elapsed > 0 && e.timeStamp - lastTime < 80 ? ((state.travel - startTravel) / elapsed) * 1000 : 0
    state.fling = reduceMotion ? 0 : clamp(velocity, -MAX_FLING, MAX_FLING) - state.cruise * speed.get()
  }

  const handleCancel = () => {
    const state = stateRef.current
    if (!state.dragging) return
    state.dragging = false
    state.fling = 0
    setDragging(false)
    applyScale()
  }

  const centerContent = children != null && children !== false ? children : renderCenterIcon(center, size)

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-circular-text=""
      className={`relative rounded-full text-center leading-tight select-none cursor-pointer motion-reduce:cursor-default! ${className}`}
      style={{
        width: size,
        height: size,
        fontSize,
        fontWeight,
        color: color || undefined,
        perspective: size * 2.5,
        cursor: draggable ? (dragging ? 'grabbing' : 'grab') : undefined,
        touchAction: draggable ? 'pan-y' : undefined,
        userSelect: draggable ? 'none' : undefined,
        WebkitUserSelect: draggable ? 'none' : undefined,
      }}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      onPointerMove={handleMove}
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
    >
      <m.div
        className="absolute inset-0 [transform-style:preserve-3d]"
        style={{ rotateX: tiltX, rotateY: tiltY, scale }}
      >
        <m.div className="absolute inset-0 motion-reduce:transform-none!" style={{ rotateX: staticTilt }}>
          <span
            className="pointer-events-none absolute inset-[1.3em] rounded-full border-solid border-current transition-opacity duration-[400ms] motion-reduce:transition-none"
            style={{
              borderWidth: Math.max(1, fontSize / 16),
              borderColor: ringColor || undefined,
              opacity: ring ? 1 : 0,
            }}
          />
          <m.div className="absolute inset-0" style={{ rotate: rotation }}>
            {letters.map((letter, i) => (
              <span
                key={i}
                className={`absolute inset-0 inline-block whitespace-pre ${settled ? LETTER_EASE : ''}`}
                style={{ transform: `rotate(${angles[i] ?? 0}deg)` }}
              >
                <span
                  ref={
                    i < glyphs.length
                      ? (el: HTMLSpanElement | null) => {
                          glyphRefs.current[i] = el
                        }
                      : undefined
                  }
                >
                  {letter}
                </span>
              </span>
            ))}
          </m.div>
        </m.div>
        {centerContent != null ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">{centerContent}</div>
        ) : null}
      </m.div>
    </div>
  )
}

export default CircularText

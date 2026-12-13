import {
  m,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react'
import { SPRING, spring } from '../lib/motion'
import TechIcon, { TECH_LABELS, type TechId } from './TechIcon'
import { useFinePointer } from './Magnetic'

// Prerender and hydration both see `false`, keeping SSR and initial client markup
// identical; interactive parallax attaches cleanly right after hydration.
const subscribeHydrated = () => () => {}
const getClientHydrated = () => true
const getServerHydrated = () => false

/**
 * Three depth planes (near, mid, far). Positive depths drift toward the pointer
 * and lead scroll motion; negative depth counter-drifts subtly for layered parallax.
 */
const DEPTH_LAYERS = [1, 0.5, -0.65] as const

/** Non-adjacent deterministic layer assignment so neighboring skills sit on different planes. */
const LAYER_ORDER = [0, 2, 1, 0, 1, 2, 1, 0, 2] as const

function getSkillDepth(index: number): number {
  return DEPTH_LAYERS[LAYER_ORDER[index % LAYER_ORDER.length]]
}

/** Max cursor travel (px) for the deepest layer: label moves 5.5px, icon moves an extra 2.5px (8px total). */
const LABEL_CURSOR_TRAVEL = 5.5
const ICON_EXTRA_TRAVEL = 2.5

/** Max vertical scroll parallax displacement (px) for the deepest layer. */
const MAX_SCROLL_TRAVEL = 10

const ICON_CLASS = 'h-9 w-9 shrink-0 md:h-10 md:w-10'
const LABEL_BASE_CLASS = 'mono-label text-[13px] tracking-[0.06em] md:text-[14px]'
const GROUP_BASE_CLASS = 'relative flex flex-wrap items-center gap-x-6 gap-y-5'

const ICON_REST = { y: 0, scale: 1 }
const ICON_HOVERED = { y: -3, scale: 1.08 }
const ICON_HOVER_TRANSITION = spring('snappy')

type SkillParallaxProps = {
  /** Ordered list of technologies in this category. */
  skills: readonly TechId[]
  /**
   * Enables cursor-driven parallax on desktop (`lg+`) with a fine pointer.
   * Defaults to `true`; pass `false` in compact `<lg` collapsible views.
   */
  enableCursorParallax?: boolean
  className?: string
}

type InteractiveProps = {
  skills: readonly TechId[]
  enableCursorParallax: boolean
  finePointer: boolean
  className: string
}

type SkillItemProps = {
  skillId: TechId
  index: number
  smoothX: MotionValue<number>
  smoothY: MotionValue<number>
  scrollYProgress: MotionValue<number>
  hoverEnabled: boolean
  isHovered: boolean
  isDimmed: boolean
  onHoverStart: (id: TechId) => void
  onHoverEnd: (id: TechId) => void
}

function SkillItem({
  skillId,
  index,
  smoothX,
  smoothY,
  scrollYProgress,
  hoverEnabled,
  isHovered,
  isDimmed,
  onHoverStart,
  onHoverEnd,
}: SkillItemProps) {
  const depth = getSkillDepth(index)
  const labelTravel = depth * LABEL_CURSOR_TRAVEL
  const iconExtraTravel = depth * ICON_EXTRA_TRAVEL
  const scrollTravel = depth * MAX_SCROLL_TRAVEL

  const itemX = useTransform(smoothX, (v) => v * labelTravel || 0)
  const itemY = useTransform(smoothY, (v) => v * labelTravel || 0)
  const iconExtraX = useTransform(smoothX, (v) => v * iconExtraTravel || 0)
  const iconExtraY = useTransform(smoothY, (v) => v * iconExtraTravel || 0)
  const scrollY = useTransform(scrollYProgress, [0, 1], [-scrollTravel, scrollTravel])

  const handlePointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (!hoverEnabled || event.pointerType === 'touch') return
    onHoverStart(skillId)
  }

  const handlePointerLeave = () => {
    if (!hoverEnabled) return
    onHoverEnd(skillId)
  }

  return (
    <m.div style={{ y: scrollY }} data-skill-scroll={skillId}>
      <m.div
        style={{ x: itemX, y: itemY }}
        data-skill-item={skillId}
        data-dimmed={isDimmed ? 'true' : undefined}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        className={`group/skill flex items-center gap-2.5 transition-opacity duration-(--motion-duration-fast) ease-out-quart ${
          isDimmed ? 'opacity-55' : 'opacity-100'
        }`}
      >
        <m.span
          style={{ x: iconExtraX, y: iconExtraY }}
          data-skill-icon-parallax={skillId}
          className="inline-flex shrink-0"
        >
          <m.span
            initial={false}
            animate={isHovered ? ICON_HOVERED : ICON_REST}
            transition={ICON_HOVER_TRANSITION}
            data-skill-icon-hover={skillId}
            className="inline-flex shrink-0"
          >
            <TechIcon id={skillId} className={ICON_CLASS} />
          </m.span>
        </m.span>
        <span
          className={`${LABEL_BASE_CLASS} transition-colors duration-(--motion-duration-fast) ease-out-quart ${
            isHovered ? 'text-magenta' : 'text-paper/85'
          }`}
        >
          {TECH_LABELS[skillId]}
        </span>
      </m.div>
    </m.div>
  )
}

function InteractiveSkillGrid({ skills, enableCursorParallax, finePointer, className }: InteractiveProps) {
  const groupRef = useRef<HTMLDivElement>(null)
  const [hoveredSkill, setHoveredSkill] = useState<TechId | null>(null)

  const cursorEnabled = enableCursorParallax && finePointer
  const hoverEnabled = finePointer
  const activeHovered = hoverEnabled ? hoveredSkill : null

  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const smoothX = useSpring(pointerX, SPRING.soft)
  const smoothY = useSpring(pointerY, SPRING.soft)

  const { scrollYProgress } = useScroll({
    target: groupRef,
    offset: ['start end', 'end start'],
  })

  useEffect(() => {
    if (!cursorEnabled) {
      pointerX.set(0)
      pointerY.set(0)
    }
  }, [cursorEnabled, pointerX, pointerY])

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!cursorEnabled || event.pointerType === 'touch') return
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const nx = Math.max(-1, Math.min(1, (event.clientX - rect.left) / (rect.width / 2) - 1))
    const ny = Math.max(-1, Math.min(1, (event.clientY - rect.top) / (rect.height / 2) - 1))
    pointerX.set(nx)
    pointerY.set(ny)
  }

  const resetPointer = () => {
    pointerX.set(0)
    pointerY.set(0)
    setHoveredSkill(null)
  }

  const handleHoverStart = (id: TechId) => {
    setHoveredSkill(id)
  }

  const handleHoverEnd = (id: TechId) => {
    setHoveredSkill((current) => (current === id ? null : current))
  }

  return (
    <div
      ref={groupRef}
      data-skill-group=""
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      onPointerCancel={resetPointer}
      className={`group/skills ${GROUP_BASE_CLASS} ${className}`.trim()}
    >
      {skills.map((skillId, index) => {
        const isHovered = activeHovered === skillId
        const isDimmed = activeHovered !== null && !isHovered
        return (
          <SkillItem
            key={skillId}
            skillId={skillId}
            index={index}
            smoothX={smoothX}
            smoothY={smoothY}
            scrollYProgress={scrollYProgress}
            hoverEnabled={hoverEnabled}
            isHovered={isHovered}
            isDimmed={isDimmed}
            onHoverStart={handleHoverStart}
            onHoverEnd={handleHoverEnd}
          />
        )
      })}
    </div>
  )
}

/**
 * Interactive technology stack grid with layered cursor parallax (desktop +
 * fine pointer), subtle hover emphasis, and scroll-linked vertical parallax.
 *
 * Prerender, hydration, and `prefers-reduced-motion` render plain static items
 * with identical semantics and zero transforms.
 */
function SkillParallax({ skills, enableCursorParallax = true, className = '' }: SkillParallaxProps) {
  const hydrated = useSyncExternalStore(subscribeHydrated, getClientHydrated, getServerHydrated)
  const reduceMotion = useReducedMotion()
  // Only devices that hover with a precise pointer (mouse, trackpad) get cursor effects.
  const finePointer = useFinePointer()

  if (!hydrated || reduceMotion) {
    return (
      <div data-skill-group="" className={`${GROUP_BASE_CLASS} ${className}`.trim()}>
        {skills.map((skillId) => (
          <div key={skillId} data-skill-item={skillId} className="flex items-center gap-2.5">
            <TechIcon id={skillId} className={ICON_CLASS} />
            <span className={`${LABEL_BASE_CLASS} text-paper/85`}>{TECH_LABELS[skillId]}</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <InteractiveSkillGrid
      skills={skills}
      enableCursorParallax={enableCursorParallax}
      finePointer={finePointer}
      className={className}
    />
  )
}

export default SkillParallax

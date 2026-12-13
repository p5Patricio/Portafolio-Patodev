import { DURATION } from './motion'

/**
 * Welcome intro: on the first home visit of a browser session the hero logo
 * appears large in the middle of the screen over a veil, then flies into its
 * hero slot while the veil fades and the hero choreography starts.
 *
 * The inline bootstrap in `index.html` decides before first paint whether it
 * plays (home route, no hash, no reduced motion, not yet played this session).
 * It sets these classes on <html>, which `src/index.css` turns into the veil,
 * the lifted stage and the paused hero choreography:
 *
 * - `intro-run`: set for the whole page load. Marks that the intro played.
 * - `intro`: hero choreography and the like capsule wait while it is set.
 * - `intro-veil`: the full-screen veil is visible.
 * - `intro-stage`: the logo stage is lifted out to the centre of the screen.
 *
 * The bootstrap also removes the last three after `INTRO_FAILSAFE_MS`, so a
 * script error can never leave the page covered.
 */
export const INTRO_CLASSES = {
  run: 'intro-run',
  hold: 'intro',
  veil: 'intro-veil',
  stage: 'intro-stage',
} as const

export const INTRO_STORAGE_KEY = 'portfolio:intro'

const ms = (seconds: number) => Math.round(seconds * 1000)

export const INTRO_TIMING = {
  /** The large logo fades and grows in. */
  enter: ms(DURATION.slow),
  /** It holds in the centre so the 3D turn-in can land. */
  hold: 450,
  /** It flies into its hero slot. */
  flight: ms(DURATION.slower),
  /** The veil fades out, starting with the flight. */
  veil: ms(DURATION.slow),
} as const

/** When the hero choreography is released (the flight starts). */
export const INTRO_RELEASE_MS = INTRO_TIMING.enter + INTRO_TIMING.hold

/** Must match the failsafe timeout in the `index.html` bootstrap. */
export const INTRO_FAILSAFE_MS = 5000

/** True when the welcome intro is playing on this page load. */
export function introIsRunning(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains(INTRO_CLASSES.run)
}

/**
 * Transform that maps the lifted stage (`from`) onto its hero slot (`to`),
 * around the stage's centre (the default transform origin).
 */
export function flightTransform(from: DOMRect, to: DOMRect): string {
  const dx = to.left + to.width / 2 - (from.left + from.width / 2)
  const dy = to.top + to.height / 2 - (from.top + from.height / 2)
  return `translate(${dx}px, ${dy}px) scale(${to.width / from.width})`
}

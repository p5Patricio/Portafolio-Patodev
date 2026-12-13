import { scrollToTarget } from './smoothScroll'
import { useCallback, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { DURATION, EASE } from './motion'

/**
 * Route transitions through the View Transitions API.
 *
 * React Router's own `viewTransition` option (`<Link viewTransition>`,
 * `navigate(to, { viewTransition: true })`, `useViewTransitionState`) only
 * works under a data router (`RouterProvider`); this app renders a
 * declarative `<BrowserRouter>` / `<StaticRouter>` pair for the prerender,
 * where that option is silently ignored and `useViewTransitionState` throws.
 * So the same idea is wired here by hand: the navigation runs inside
 * `document.startViewTransition`, and the update callback resolves once the
 * new route has committed (App calls `notifyRouteCommitted` from a layout
 * effect), after the scroll position for the new page has been set.
 *
 * Browsers without the API fall through to the link's normal navigation, and
 * the CSS (src/index.css, "Route transitions") drops every animation under
 * `prefers-reduced-motion: reduce`.
 */

/**
 * Fixed chrome present on every route keeps its own name, so it holds still
 * (cross-fading only its contents) while the page underneath cross-fades and
 * shifts. Nothing else is named: the route change is a plain page cross-fade.
 */
export const HEADER_TRANSITION_NAME = 'site-header'
export const LIKE_CAPSULE_TRANSITION_NAME = 'like-capsule'

/**
 * Safety net: if the route commit signal never arrives, let the browser
 * capture the new state anyway instead of freezing rendering until its own
 * (much longer) update-callback timeout aborts the transition.
 */
const COMMIT_TIMEOUT_MS = 1000

export function supportsViewTransitions(): boolean {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function'
}

const pendingCommits = new Set<() => void>()

/** Called by App after every route commit; releases the pending transition's update callback. */
export function notifyRouteCommitted(): void {
  for (const settle of [...pendingCommits]) settle()
}

/** Instant scroll (the page scrolls smoothly otherwise): the hash target, or the top. */
function settleScroll(hash: string): void {
  const target = hash ? document.getElementById(decodeURIComponent(hash)) : null
  scrollToTarget(target ?? 0, { immediate: true })
}

/** Runs `navigate(to)` inside a view transition. Callers check `supportsViewTransitions()` first. */
export function startRouteTransition(to: string, navigate: (to: string) => void): void {
  const hashIndex = to.indexOf('#')
  const hash = hashIndex === -1 ? '' : to.slice(hashIndex + 1)
  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const settle = () => {
          pendingCommits.delete(settle)
          window.clearTimeout(timer)
          settleScroll(hash)
          resolve()
        }
        const timer = window.setTimeout(settle, COMMIT_TIMEOUT_MS)
        pendingCommits.add(settle)
        navigate(to)
      }),
  )

  // `ready` rejects when the animation is skipped (e.g. a newer navigation);
  // the DOM update still happens, so there is nothing to recover.
  transition.ready.catch(() => {})
  transition.finished.catch(() => {})
}

export type ThemeTransitionOrigin = { x: number; y: number }

const THEME_WAVE_DURATION_MS = Math.round(DURATION.slow * 1000)
const THEME_WAVE_EASING = `cubic-bezier(${EASE.inOutQuart.join(', ')})`

let activeThemeTransitions = 0

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Runs a theme switch inside the View Transitions API, revealing the new
 * theme as a growing circle from `origin` via WAAPI on `::view-transition-new(root)`.
 * Falls back to applying immediately when the API is unavailable or the user
 * prefers reduced motion.
 */
export function startThemeTransition(apply: () => void, origin: ThemeTransitionOrigin): void {
  if (!supportsViewTransitions() || prefersReducedMotion()) {
    apply()
    return
  }

  const root = document.documentElement
  const endRadius = Math.hypot(
    Math.max(origin.x, window.innerWidth - origin.x),
    Math.max(origin.y, window.innerHeight - origin.y),
  )

  activeThemeTransitions += 1
  root.dataset.vt = 'theme'

  const transition = document.startViewTransition(() => {
    flushSync(apply)
  })

  transition.ready
    .then(() => {
      root.animate?.(
        {
          clipPath: [
            `circle(0px at ${origin.x}px ${origin.y}px)`,
            `circle(${endRadius}px at ${origin.x}px ${origin.y}px)`,
          ],
        },
        {
          duration: THEME_WAVE_DURATION_MS,
          easing: THEME_WAVE_EASING,
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => {})

  transition.finished
    .catch(() => {})
    .finally(() => {
      activeThemeTransitions = Math.max(0, activeThemeTransitions - 1)
      if (activeThemeTransitions === 0 && root.dataset.vt === 'theme') {
        delete root.dataset.vt
      }
    })
}

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.altKey && !event.ctrlKey && !event.shiftKey
}

/**
 * Click handler for links to another route: `onClick={(e) => transitionTo(e, '/galeria')}`.
 * It takes over only plain left clicks on same-tab links when the browser
 * supports view transitions; everything else keeps the link's own behavior
 * (router navigation for `<Link>`, a full page load for a plain `<a>`).
 */
export function useViewTransitionClick() {
  const navigate = useNavigate()
  return useCallback(
    (event: MouseEvent<HTMLAnchorElement>, to: string) => {
      if (event.defaultPrevented || !isPlainLeftClick(event) || !supportsViewTransitions()) return
      const target = event.currentTarget.getAttribute('target')
      if (target && target !== '_self') return
      event.preventDefault()
      startRouteTransition(to, (path) => navigate(path))
    },
    [navigate],
  )
}

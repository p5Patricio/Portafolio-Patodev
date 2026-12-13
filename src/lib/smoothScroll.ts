import Lenis from 'lenis'

/**
 * Inertial ("smooth") scrolling with Lenis: wheel and keyboard scrolls ease
 * out instead of stopping dead. Touch keeps the platform's own momentum, and
 * visitors who prefer reduced motion keep native scrolling.
 *
 * Lenis drives the real window scroll, so `window.scrollY`, scroll events and
 * framer-motion's `useScroll` keep working. Code that scrolls the page goes
 * through the helpers below so it does not fight the eased scroll.
 */

let lenis: Lenis | null = null

/** In-page anchors that keep the browser's own jump (focus has to move with it). */
const NATIVE_ANCHORS = new Set(['#main-content'])

function onAnchorClick(event: MouseEvent) {
  if (!lenis || event.defaultPrevented || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = (event.target as Element | null)?.closest?.('a[href^="#"]')
  const hash = link?.getAttribute('href')
  if (!hash || NATIVE_ANCHORS.has(hash)) return
  const target = hash === '#' ? null : document.getElementById(decodeURIComponent(hash.slice(1)))
  if (!target) return
  event.preventDefault()
  // `force`: the mobile menu link closes the menu (and unlocks scrolling) in the same click.
  lenis.scrollTo(target, { force: true })
  if (location.hash !== hash) history.pushState(null, '', hash)
}

/** Starts smooth scrolling for the page; returns the teardown. No-op under reduced motion. */
export function startSmoothScroll(): () => void {
  if (lenis || typeof window === 'undefined') return () => {}
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  const instance = new Lenis({ autoRaf: true })
  lenis = instance
  document.addEventListener('click', onAnchorClick)
  return () => {
    document.removeEventListener('click', onAnchorClick)
    instance.destroy()
    if (lenis === instance) lenis = null
  }
}

/** Scrolls to an element (honouring `scroll-padding-top`) or to a y offset. */
export function scrollToTarget(target: Element | number, { immediate = false } = {}): void {
  if (lenis) {
    lenis.scrollTo(target, { immediate, force: true })
    return
  }
  const behavior: ScrollBehavior = immediate ? 'instant' : 'smooth'
  if (typeof target === 'number') window.scrollTo({ top: target, left: 0, behavior })
  else target.scrollIntoView({ block: 'start', behavior })
}

/** Locks page scrolling (e.g. behind a modal); `false` releases it. */
export function setScrollLocked(locked: boolean): void {
  document.body.style.overflow = locked ? 'hidden' : ''
  if (locked) lenis?.stop()
  else lenis?.start()
}

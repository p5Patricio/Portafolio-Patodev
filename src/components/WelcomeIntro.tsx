import { useEffect } from 'react'
import { EASE } from '../lib/motion'
import { INTRO_CLASSES, INTRO_STORAGE_KEY, INTRO_TIMING, flightTransform, introIsRunning } from '../lib/intro'

const bezier = (curve: readonly number[]) => `cubic-bezier(${curve.join(',')})`

/**
 * Runs the welcome intro (see `src/lib/intro.ts`). Renders the veil, which is
 * present in the prerendered HTML but only visible under `html.js.intro-veil`,
 * so it covers the page before hydration and never shows without JS.
 *
 * The stage flies while it is still lifted and rendered at the large size, so
 * the 3D canvas is scaled down (crisp), and only drops back into its slot,
 * at the same on-screen box, once the flight ends.
 */
function WelcomeIntro() {
  useEffect(() => {
    if (!introIsRunning()) return
    const root = document.documentElement
    const stage = document.querySelector<HTMLElement>('[data-intro-stage]')
    const slot = document.querySelector<HTMLElement>('[data-intro-slot]')
    const veil = document.querySelector<HTMLElement>('[data-intro-veil]')
    try {
      sessionStorage.setItem(INTRO_STORAGE_KEY, '1')
    } catch {
      // Private mode: the intro simply plays again next time.
    }

    const finish = () => {
      root.classList.remove(INTRO_CLASSES.hold, INTRO_CLASSES.veil, INTRO_CLASSES.stage)
    }
    if (!stage || !slot || !veil || typeof stage.animate !== 'function') {
      finish()
      return
    }

    const animations: Animation[] = []
    const timers: number[] = []

    animations.push(
      stage.animate([{ opacity: 0, transform: 'scale(0.86)' }, { opacity: 1, transform: 'none' }], {
        duration: INTRO_TIMING.enter,
        easing: bezier(EASE.outExpo),
        fill: 'backwards',
      })
    )

    timers.push(
      window.setTimeout(() => {
        // The hero choreography starts as the logo leaves the centre.
        root.classList.remove(INTRO_CLASSES.hold)

        const from = stage.getBoundingClientRect()
        const to = slot.getBoundingClientRect()
        const flight = stage.animate([{ transform: 'none' }, { transform: flightTransform(from, to) }], {
          duration: INTRO_TIMING.flight,
          easing: bezier(EASE.inOutQuart),
          fill: 'forwards',
        })
        animations.push(flight)
        animations.push(
          veil.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: INTRO_TIMING.veil,
            easing: bezier(EASE.outQuart),
            fill: 'forwards',
          })
        )
        flight.finished
          .then(() => {
            // Same frame: drop the stage into its slot, then clear the flight.
            finish()
            flight.cancel()
          })
          .catch(finish)
      }, INTRO_TIMING.enter + INTRO_TIMING.hold)
    )

    return () => {
      timers.forEach(clearTimeout)
      animations.forEach((animation) => animation.cancel())
      finish()
    }
  }, [])

  return <div data-intro-veil aria-hidden="true" className="intro-veil" />
}

export default WelcomeIntro

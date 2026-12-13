import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import WelcomeIntro from '../WelcomeIntro'
import { INTRO_CLASSES, INTRO_RELEASE_MS, INTRO_STORAGE_KEY, flightTransform } from '../../lib/intro'

const root = document.documentElement
const ALL = Object.values(INTRO_CLASSES)

function Stage() {
  return (
    <div data-intro-slot>
      <div data-intro-stage />
    </div>
  )
}

describe('WelcomeIntro', () => {
  let resolveFlight: () => void
  const animate = vi.fn()

  beforeEach(() => {
    sessionStorage.clear()
    animate.mockReset()
    animate.mockImplementation((keyframes: Keyframe[]) => {
      const isFlight = keyframes.some((frame) => String(frame.transform).startsWith('translate'))
      const finished = isFlight
        ? new Promise<void>((resolve) => {
            resolveFlight = resolve
          })
        : Promise.resolve()
      return { finished, cancel: vi.fn() }
    })
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate']
  })

  afterEach(() => {
    vi.useRealTimers()
    root.classList.remove(...ALL)
    Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  })

  it('renders a decorative veil and does nothing when the intro is not running', () => {
    const { container } = render(<WelcomeIntro />)
    const veil = container.querySelector('[data-intro-veil]')
    expect(veil).toHaveAttribute('aria-hidden', 'true')
    expect(animate).not.toHaveBeenCalled()
    expect(sessionStorage.getItem(INTRO_STORAGE_KEY)).toBeNull()
  })

  it('holds the hero, then releases it as the logo flies and clears every class when it lands', async () => {
    vi.useFakeTimers()
    root.classList.add(...ALL)
    render(
      <>
        <Stage />
        <WelcomeIntro />
      </>
    )

    expect(sessionStorage.getItem(INTRO_STORAGE_KEY)).toBe('1')
    expect(root).toHaveClass(INTRO_CLASSES.hold, INTRO_CLASSES.veil, INTRO_CLASSES.stage)

    act(() => {
      vi.advanceTimersByTime(INTRO_RELEASE_MS)
    })
    expect(root).not.toHaveClass(INTRO_CLASSES.hold)
    expect(root).toHaveClass(INTRO_CLASSES.veil, INTRO_CLASSES.stage)

    await act(async () => {
      resolveFlight()
    })
    expect(root).not.toHaveClass(INTRO_CLASSES.veil)
    expect(root).not.toHaveClass(INTRO_CLASSES.stage)
    // `intro-run` stays for the page load so the hero logo slot skips its own entrance.
    expect(root).toHaveClass(INTRO_CLASSES.run)
  })

  it('clears the page at once when the stage is missing', () => {
    root.classList.add(...ALL)
    render(<WelcomeIntro />)
    expect(root).not.toHaveClass(INTRO_CLASSES.hold)
    expect(root).not.toHaveClass(INTRO_CLASSES.veil)
    expect(root).not.toHaveClass(INTRO_CLASSES.stage)
  })

  it('maps the lifted stage onto its slot around their centres', () => {
    const from = new DOMRect(100, 100, 400, 200) // centre (300, 200)
    const to = new DOMRect(700, 300, 200, 100) // centre (800, 350)
    expect(flightTransform(from, to)).toBe('translate(500px, 150px) scale(0.5)')
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../test-utils'
import LanguageSelector from '../LanguageSelector'
import MotionProvider from '../MotionProvider'
import ThemeToggle from '../ThemeToggle'

function allowMotion() {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
}

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    delete document.documentElement.dataset.vt
  })

  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition')
    delete document.documentElement.dataset.theme
    delete document.documentElement.dataset.vt
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('flips label and aria-pressed when switching themes instantaneously without View Transitions', async () => {
    const user = userEvent.setup()

    renderWithProviders(
      <MotionProvider>
        <ThemeToggle />
      </MotionProvider>,
    )

    const button = screen.getByRole('button', { name: 'Cambiar a tema claro' })
    expect(button).toHaveAttribute('aria-pressed', 'false')

    await user.click(button)

    expect(button).toHaveAccessibleName('Cambiar a tema oscuro')
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.dataset.vt).toBeUndefined()
  })

  it('uses English accessible labels when the language switches to EN', async () => {
    const user = userEvent.setup()

    renderWithProviders(
      <MotionProvider>
        <LanguageSelector />
        <ThemeToggle />
      </MotionProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'EN' }))

    const button = screen.getByRole('button', { name: 'Switch to light theme' })
    await user.click(button)
    expect(button).toHaveAccessibleName('Switch to dark theme')
  })

  it('runs a circular view transition from the button center when supported and motion is allowed', async () => {
    allowMotion()
    const user = userEvent.setup()

    let resolveFinished!: () => void
    const finished = new Promise<void>((resolve) => {
      resolveFinished = resolve
    })
    const start = vi.fn((update: () => unknown) => {
      const ready = Promise.resolve(update())
      return { finished, ready, updateCallbackDone: ready }
    })
    Object.defineProperty(document, 'startViewTransition', { configurable: true, writable: true, value: start })

    const animate = vi.fn()
    Object.defineProperty(document.documentElement, 'animate', {
      configurable: true,
      writable: true,
      value: animate,
    })

    renderWithProviders(
      <MotionProvider>
        <ThemeToggle />
      </MotionProvider>,
    )

    const button = screen.getByRole('button', { name: 'Cambiar a tema claro' })
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 20,
      width: 44,
      height: 44,
      right: 144,
      bottom: 64,
      x: 100,
      y: 20,
      toJSON: () => ({}),
    })

    await user.click(button)

    expect(start).toHaveBeenCalledTimes(1)
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.dataset.vt).toBe('theme')

    await waitFor(() => {
      expect(animate).toHaveBeenCalledWith(
        expect.objectContaining({
          clipPath: [
            'circle(0px at 122px 42px)',
            expect.stringMatching(/^circle\([\d.]+px at 122px 42px\)$/),
          ],
        }),
        expect.objectContaining({
          duration: 650,
          easing: 'cubic-bezier(0.76, 0, 0.24, 1)',
          pseudoElement: '::view-transition-new(root)',
        }),
      )
    })

    resolveFinished()
    await waitFor(() => {
      expect(document.documentElement.dataset.vt).toBeUndefined()
    })

    Reflect.deleteProperty(document.documentElement, 'animate')
  })
})

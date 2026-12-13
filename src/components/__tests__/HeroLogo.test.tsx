import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import HeroLogo, { LOGO_SVG_URL } from '../HeroLogo'

const scene = {
  setPointer: vi.fn(),
  drag: vi.fn(),
  release: vi.fn(),
  playIntro: vi.fn(),
  setSize: vi.fn(),
  setActive: vi.fn(),
  dispose: vi.fn(),
}
let firstFrame: (() => void) | undefined
const createLogoScene = vi.fn((_canvas: HTMLCanvasElement, _svg: string, onFirstFrame?: () => void) => {
  firstFrame = onFirstFrame
  return scene
})

vi.mock('../../lib/logo3d/scene', () => ({ createLogoScene: (...args: Parameters<typeof createLogoScene>) => createLogoScene(...args) }))

const originalMatchMedia = window.matchMedia

function allowMotion() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

describe('HeroLogo', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    firstFrame = undefined
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: async () => '<svg></svg>' }))
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    )
  })

  afterEach(() => {
    window.matchMedia = originalMatchMedia
    vi.unstubAllGlobals()
  })

  it('renders the accessible 2D logo and a hidden, decorative canvas', () => {
    render(<HeroLogo label="Logo personal" />)
    expect(screen.getByRole('img', { name: 'Logo personal' })).toBeInTheDocument()
    const canvas = screen.getByTestId('hero-logo-3d')
    expect(canvas).toHaveAttribute('aria-hidden', 'true')
    expect(canvas).toHaveClass('opacity-0', 'pointer-events-none')
  })

  it('keeps the 2D logo under prefers-reduced-motion (no three.js load)', async () => {
    render(<HeroLogo label="Logo personal" />)
    await act(async () => {})
    expect(fetch).not.toHaveBeenCalled()
    expect(createLogoScene).not.toHaveBeenCalled()
  })

  it('loads the 3D scene from the logo SVG and cross-fades once the first frame is drawn', async () => {
    allowMotion()
    const { unmount } = render(<HeroLogo label="Logo personal" />)
    await waitFor(() => expect(createLogoScene).toHaveBeenCalledTimes(1))
    expect(fetch).toHaveBeenCalledWith(LOGO_SVG_URL)
    expect(createLogoScene.mock.calls[0][1]).toBe('<svg></svg>')
    expect(scene.playIntro).not.toHaveBeenCalled()

    const canvas = screen.getByTestId('hero-logo-3d')
    expect(canvas).toHaveClass('opacity-0')
    act(() => firstFrame?.())
    expect(canvas).toHaveClass('opacity-100')
    expect(canvas).not.toHaveClass('pointer-events-none')

    unmount()
    expect(scene.dispose).toHaveBeenCalled()
  })

  it('plays the turn-in when the welcome intro asks for it', async () => {
    allowMotion()
    render(<HeroLogo label="Logo personal" playIntro />)
    await waitFor(() => expect(scene.playIntro).toHaveBeenCalledTimes(1))
  })

  it('keeps the 2D logo when the SVG cannot be loaded', async () => {
    allowMotion()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    render(<HeroLogo label="Logo personal" />)
    await act(async () => {})
    expect(createLogoScene).not.toHaveBeenCalled()
    expect(screen.getByTestId('hero-logo-3d')).toHaveClass('opacity-0')
  })

  it('spins only on a real horizontal drag, and releases it on pointer up', async () => {
    allowMotion()
    render(<HeroLogo label="Logo personal" />)
    await waitFor(() => expect(createLogoScene).toHaveBeenCalled())
    const canvas = screen.getByTestId('hero-logo-3d')

    fireEvent.pointerDown(canvas, { clientX: 100 })
    fireEvent.pointerMove(canvas, { clientX: 102 })
    expect(scene.drag).not.toHaveBeenCalled()

    fireEvent.pointerMove(canvas, { clientX: 130 })
    expect(scene.drag).toHaveBeenCalledWith(30)
    fireEvent.pointerUp(canvas)
    expect(scene.release).toHaveBeenCalledTimes(1)
  })
})

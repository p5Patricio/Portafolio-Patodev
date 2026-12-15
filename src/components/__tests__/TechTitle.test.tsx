import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../test-utils'
import { useTheme } from '../../context/ThemeContext'
import TechTitle from '../TechTitle'

vi.mock('../TechText', async () => {
  const { useEffect } = await import('react')

  return {
    default: function MockTechText({
      onReady,
      layout,
      color,
      accentColor,
    }: {
      onReady?: () => void
      layout?: { lines: { top: number }[] } | null
      color?: string
      accentColor?: string
    }) {
      useEffect(() => {
        onReady?.()
      }, [onReady])

      return (
        <canvas
          data-testid="tech-text-canvas"
          data-first-line-top={layout?.lines[0]?.top}
          data-color={color}
          data-accent-color={accentColor}
        />
      )
    },
  }
})

const mockMotionPreference = (reduced: boolean) => {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? reduced : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
}

const mockRangeMeasurement = () => {
  vi.spyOn(document, 'createRange').mockImplementation(
    () =>
      ({
        setStart: vi.fn(),
        setEnd: vi.fn(),
        getClientRects: () => [
          {
            left: 0,
            top: 0,
            right: 10,
            bottom: 20,
            width: 10,
            height: 20,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          },
        ],
      }) as unknown as Range
  )
}

describe('TechTitle', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('keeps the real heading accessible without canvas under reduced motion', () => {
    mockMotionPreference(true)
    const { container } = renderWithProviders(
      <TechTitle as="h2" id="projects-heading" className="text-2xl">
        Proyectos
      </TechTitle>
    )

    const heading = screen.getByRole('heading', { name: /proyectos/i })
    const source = container.querySelector('.tech-title-source')

    expect(heading).toBeInTheDocument()
    expect(heading).toHaveAttribute('id', 'projects-heading')
    expect(heading.tagName.toLowerCase()).toBe('h2')
    expect(source).toHaveAttribute('data-tech-text-ready', 'false')
    expect((source as HTMLElement).style.color).toBe('')
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
  })

  it('hides DOM glyphs only after the decorative canvas reports ready', async () => {
    mockMotionPreference(false)
    mockRangeMeasurement()
    const { container } = renderWithProviders(<TechTitle as="h2">Proyectos</TechTitle>)
    const source = container.querySelector('.tech-title-source')

    expect(source).toHaveAttribute('data-tech-text-ready', 'false')
    expect((source as HTMLElement).style.color).toBe('')

    await waitFor(() => {
      expect(source).toHaveAttribute('data-tech-text-ready', 'true')
    })

    expect((source as HTMLElement).style.color).toBe('transparent')
    expect(source).toHaveTextContent('Proyectos')
    expect(screen.getAllByText('Proyectos')).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Proyectos' })).toBeInTheDocument()
    expect(screen.getByTestId('tech-text-canvas').parentElement).toHaveAttribute('aria-hidden', 'true')
  })

  it('keeps plain text (no canvas) outside its enhanceFrom media query', async () => {
    mockMotionPreference(false)
    mockRangeMeasurement()
    const { container } = renderWithProviders(
      <TechTitle as="h2" enhanceFrom="(min-width: 1024px)">
        Proyectos
      </TechTitle>
    )
    // The mocked viewport query does not match (a phone).
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByTestId('tech-text-canvas')).not.toBeInTheDocument()
    const source = container.querySelector('.tech-title-source') as HTMLElement
    expect(source).toHaveAttribute('data-tech-text-ready', 'false')
    expect(source.style.color).toBe('')
  })

  it('mounts the canvas when its enhanceFrom media query matches', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('min-width'),
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList
    )
    mockRangeMeasurement()
    renderWithProviders(
      <TechTitle as="h2" enhanceFrom="(min-width: 1024px)">
        Proyectos
      </TechTitle>
    )
    expect(await screen.findByTestId('tech-text-canvas')).toBeInTheDocument()
  })

  it('pads the canvas by 0.25em without shifting the rendered glyphs', async () => {
    mockMotionPreference(false)
    mockRangeMeasurement()
    const originalGetComputedStyle = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      if (element instanceof HTMLElement && element.tagName === 'H2') {
        return { fontSize: '51px' } as CSSStyleDeclaration
      }
      return originalGetComputedStyle(element, pseudo)
    })

    const { container } = renderWithProviders(<TechTitle as="h2">algo?</TechTitle>)

    const canvas = await screen.findByTestId('tech-text-canvas')
    const overlay = canvas.parentElement as HTMLElement
    const heading = container.querySelector('h2') as HTMLElement

    expect(canvas).toHaveAttribute('data-first-line-top', '12.75')
    expect(overlay).toHaveClass('absolute', 'inset-0')
    expect(overlay.style.top).toBe('-12.75px')
    expect(overlay.style.bottom).toBe('-12.75px')
    expect(heading.style.overflow).toBe('visible')
  })

  it('re-measures the glyphs when a late line reveal ends, so the canvas never keeps a mid-animation offset', async () => {
    mockMotionPreference(false)
    let glyphTop = 60 // still sliding in: one line lower than at rest
    vi.spyOn(document, 'createRange').mockImplementation(
      () =>
        ({
          setStart: vi.fn(),
          setEnd: vi.fn(),
          getClientRects: () => [{ left: 0, top: glyphTop, width: 10, height: 20 }],
        }) as unknown as Range
    )
    const { container } = renderWithProviders(<TechTitle as="h2">algo</TechTitle>)
    const canvas = await screen.findByTestId('tech-text-canvas')
    const midAnimationTop = Number(canvas.getAttribute('data-first-line-top'))

    glyphTop = 0
    const source = container.querySelector('.tech-title-source') as HTMLElement
    source.dispatchEvent(new Event('animationend', { bubbles: true }))

    await waitFor(() =>
      expect(Number(screen.getByTestId('tech-text-canvas').getAttribute('data-first-line-top'))).toBe(midAnimationTop - 60)
    )
  })

  it('passes dark paper colours to TechText when switching to the light theme', async () => {
    mockMotionPreference(false)
    mockRangeMeasurement()
    const user = userEvent.setup()

    function Harness() {
      const { toggleTheme } = useTheme()
      return (
        <>
          <button type="button" onClick={toggleTheme}>
            Switch theme
          </button>
          <TechTitle as="h2">Patricio</TechTitle>
        </>
      )
    }

    renderWithProviders(<Harness />)

    const canvas = await screen.findByTestId('tech-text-canvas')
    expect(canvas).toHaveAttribute('data-color', '#ffffff')
    expect(canvas).toHaveAttribute('data-accent-color', '#ffffff')

    await user.click(screen.getByRole('button', { name: 'Switch theme' }))

    expect(canvas).toHaveAttribute('data-color', '#14171c')
    expect(canvas).toHaveAttribute('data-accent-color', '#14171c')
  })
})

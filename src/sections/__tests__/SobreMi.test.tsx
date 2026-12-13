import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { screen, fireEvent, waitFor } from '@testing-library/react'
import { useReducedMotion } from 'framer-motion'
import { renderWithProviders } from '../../test-utils'
import MotionProvider from '../../components/MotionProvider'
import SobreMi from '../SobreMi'
import { SKILL_CATEGORIES } from '../../data/skills'
import { TECH_LABELS } from '../../components/TechIcon'

vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('framer-motion')>()
  return { ...actual, useReducedMotion: vi.fn(actual.useReducedMotion) }
})

const originalMatchMedia = window.matchMedia

/** Forces useIsCompactViewport() to report the <lg (collapsible) layout. */
function mockCompactViewport() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('max-width'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
  return () => {
    window.matchMedia = originalMatchMedia
  }
}

/** Reports desktop (>=lg) with a fine pointer for cursor parallax tests. */
function mockDesktopFinePointer() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('prefers-reduced-motion') || query.includes('pointer: fine'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
  return () => {
    window.matchMedia = originalMatchMedia
  }
}

describe('SobreMi', () => {
  beforeEach(() => {
    vi.mocked(useReducedMotion).mockReset()
  })

  afterEach(() => {
    window.matchMedia = originalMatchMedia
  })
  it('renders section with id sobre-mi', () => {
    renderWithProviders(<SobreMi />)
    expect(document.getElementById('sobre-mi')).toBeInTheDocument()
  })

  it('renders the title', () => {
    renderWithProviders(<SobreMi />)
    expect(screen.getByRole('heading', { name: /sobre/i })).toBeInTheDocument()
  })

  it('renders the bio paragraph as fully readable text (word-by-word reveal is scroll-driven, client-only)', () => {
    renderWithProviders(<SobreMi />)
    expect(screen.getByText(/patricio/i)).toBeInTheDocument()
  })

  it('renders the Stack block with every skill category', () => {
    renderWithProviders(<SobreMi />)
    expect(screen.getByText('Stack')).toBeInTheDocument()
    SKILL_CATEGORIES.forEach((cat) => {
      expect(screen.getByText(cat.title.es)).toBeInTheDocument()
    })
  })

  it('renders skill labels for the frontend category', () => {
    renderWithProviders(<SobreMi />)
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
  })

  it('renders a brand icon for every skill', () => {
    renderWithProviders(<SobreMi />)
    const totalSkills = SKILL_CATEGORIES.reduce((sum, cat) => sum + cat.skills.length, 0)
    const icons = screen.getAllByRole('img')
    expect(icons.length).toBe(totalSkills)
  })

  describe('below lg (compact viewport)', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('renders every category collapsed by default', () => {
      const restore = mockCompactViewport()
      const { container } = renderWithProviders(<SobreMi />)
      const details = container.querySelectorAll('details.skill-category')
      expect(details.length).toBe(SKILL_CATEGORIES.length)
      details.forEach((d) => expect(d).not.toHaveAttribute('open'))
      restore()
    })

    it('expands a category when its summary is activated', () => {
      const restore = mockCompactViewport()
      renderWithProviders(<SobreMi />)
      const summary = screen.getByText(SKILL_CATEGORIES[0].title.es).closest('summary')!
      fireEvent.click(summary)
      expect(summary.closest('details')).toHaveAttribute('open')
      restore()
    })

    it('renders the same skill labels as the desktop layout inside collapsible categories', () => {
      const restore = mockCompactViewport()
      renderWithProviders(<SobreMi />)
      SKILL_CATEGORIES.forEach((category) => {
        category.skills.forEach((skillId) => {
          expect(screen.getByText(TECH_LABELS[skillId], { selector: 'span' })).toBeInTheDocument()
        })
      })
      restore()
    })
  })

  describe('skill parallax interaction (desktop + motion)', () => {
    it('renders all skill labels in the expanded desktop layout', () => {
      renderWithProviders(<SobreMi />)
      SKILL_CATEGORIES.forEach((category) => {
        category.skills.forEach((skillId) => {
          expect(screen.getByText(TECH_LABELS[skillId], { selector: 'span' })).toBeInTheDocument()
        })
      })
    })

    it('applies per-category cursor parallax and sibling dimming on desktop fine pointer', async () => {
      const restore = mockDesktopFinePointer()
      vi.mocked(useReducedMotion).mockReturnValue(false)

      const { container } = renderWithProviders(
        <MotionProvider>
          <SobreMi />
        </MotionProvider>,
      )

      const groups = container.querySelectorAll<HTMLElement>('[data-skill-group]')
      expect(groups).toHaveLength(SKILL_CATEGORIES.length)

      const frontendGroup = groups[0]
      vi.spyOn(frontendGroup, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        top: 0,
        right: 500,
        bottom: 140,
        width: 500,
        height: 140,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      })

      const reactItem = container.querySelector<HTMLElement>('[data-skill-item="react"]')!
      const tsItem = container.querySelector<HTMLElement>('[data-skill-item="ts"]')!
      const pythonItem = container.querySelector<HTMLElement>('[data-skill-item="python"]')!

      fireEvent.pointerMove(frontendGroup, { clientX: 500, clientY: 140, pointerType: 'mouse' })
      await waitFor(() => expect(reactItem.style.transform).toMatch(/translateX\(-?\d/))

      fireEvent.pointerEnter(reactItem, { pointerType: 'mouse' })
      expect(tsItem).toHaveAttribute('data-dimmed', 'true')
      expect(pythonItem).not.toHaveAttribute('data-dimmed')

      fireEvent.pointerLeave(frontendGroup, { clientX: 500, clientY: 140, pointerType: 'mouse' })
      await waitFor(() => expect(reactItem.style.transform).toMatch(/^(none)?$/))
      expect(tsItem).not.toHaveAttribute('data-dimmed')

      restore()
    })
  })
})

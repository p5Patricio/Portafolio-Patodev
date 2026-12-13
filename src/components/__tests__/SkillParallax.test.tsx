import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { useReducedMotion } from 'framer-motion'
import MotionProvider from '../MotionProvider'
import SkillParallax from '../SkillParallax'
import type { TechId } from '../TechIcon'

// Framer caches the OS preference globally, so the hook is the seam for
// switching "prefers-reduced-motion" per test (reduced motion is ON by default
// through the matchMedia mock in setupTests).
vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('framer-motion')>()
  return { ...actual, useReducedMotion: vi.fn(actual.useReducedMotion) }
})

const originalMatchMedia = window.matchMedia

function useFinePointerDevice() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('prefers-reduced-motion') || query.includes('pointer: fine'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

const allowMotion = () => vi.mocked(useReducedMotion).mockReturnValue(false)

const SAMPLE_SKILLS: TechId[] = ['react', 'next', 'ts', 'tailwind']
const EDGE = { clientX: 400, clientY: 120, pointerType: 'mouse' }
const settle = () => new Promise((resolve) => setTimeout(resolve, 80))

function renderSkillParallax(props: { skills?: readonly TechId[]; enableCursorParallax?: boolean } = {}) {
  const result = render(
    <MotionProvider>
      <SkillParallax skills={props.skills ?? SAMPLE_SKILLS} enableCursorParallax={props.enableCursorParallax} />
    </MotionProvider>,
  )
  const group = result.container.querySelector<HTMLElement>('[data-skill-group]')!
  if (group) {
    vi.spyOn(group, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 400,
      bottom: 120,
      width: 400,
      height: 120,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
  }
  return { ...result, group }
}

describe('SkillParallax', () => {
  beforeEach(() => {
    vi.mocked(useReducedMotion).mockReset()
  })

  afterEach(() => {
    window.matchMedia = originalMatchMedia
  })

  it('renders every skill icon and label without adding tab stops', () => {
    const { container } = renderSkillParallax()

    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('Next.js')).toBeInTheDocument()
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
    expect(screen.getByText('Tailwind CSS')).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(SAMPLE_SKILLS.length)
    expect(container.querySelectorAll('[tabindex], button, a')).toHaveLength(0)
  })

  it('stays completely static under prefers-reduced-motion even with a fine pointer', async () => {
    useFinePointerDevice()
    vi.mocked(useReducedMotion).mockReturnValue(true)
    const { container, group } = renderSkillParallax()

    fireEvent.pointerMove(group, EDGE)
    const firstItem = container.querySelector<HTMLElement>('[data-skill-item="react"]')!
    const siblingItem = container.querySelector<HTMLElement>('[data-skill-item="ts"]')!
    fireEvent.pointerEnter(firstItem, { pointerType: 'mouse' })
    await settle()

    expect(firstItem.style.transform).toMatch(/^(none)?$/)
    expect(siblingItem.style.transform).toMatch(/^(none)?$/)
    expect(siblingItem).not.toHaveAttribute('data-dimmed')
    expect(container.querySelector('[data-skill-scroll]')).toBeNull()
  })

  it('prerenders plain static markup with no inline translate transforms', () => {
    allowMotion()
    const html = renderToString(
      <MotionProvider>
        <SkillParallax skills={SAMPLE_SKILLS} />
      </MotionProvider>,
    )

    expect(html).toContain('React')
    expect(html).toContain('TypeScript')
    expect(html).not.toMatch(/style="[^"]*translate/)
    expect(html).not.toContain('data-skill-scroll')
  })

  it('hydrates prerendered HTML cleanly without hydration mismatches', () => {
    useFinePointerDevice()
    allowMotion()
    const html = renderToString(
      <MotionProvider>
        <SkillParallax skills={SAMPLE_SKILLS} />
      </MotionProvider>,
    )

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    let root: ReturnType<typeof hydrateRoot> | undefined
    act(() => {
      root = hydrateRoot(
        container,
        <MotionProvider>
          <SkillParallax skills={SAMPLE_SKILLS} />
        </MotionProvider>,
      )
    })

    expect(consoleError).not.toHaveBeenCalled()
    expect(container.querySelectorAll('[data-skill-scroll]')).toHaveLength(SAMPLE_SKILLS.length)

    act(() => {
      root?.unmount()
    })
    consoleError.mockRestore()
    container.remove()
  })

  it('drifts items by layered depth on pointermove and springs back to rest on pointerleave', async () => {
    useFinePointerDevice()
    allowMotion()
    const { container, group } = renderSkillParallax()

    const reactItem = container.querySelector<HTMLElement>('[data-skill-item="react"]')!
    const nextItem = container.querySelector<HTMLElement>('[data-skill-item="next"]')!
    const reactIconLayer = container.querySelector<HTMLElement>('[data-skill-icon-parallax="react"]')!

    fireEvent.pointerMove(group, EDGE)

    await waitFor(() => {
      expect(reactItem.style.transform).toMatch(/translateX\(-?\d/)
      expect(nextItem.style.transform).toMatch(/translateX\(-?\d/)
      expect(reactIconLayer.style.transform).toMatch(/translateX\(-?\d/)
    })

    // Layered depth: adjacent items belong to different layers and drift differently.
    expect(reactItem.style.transform).not.toBe(nextItem.style.transform)

    fireEvent.pointerLeave(group, EDGE)

    await waitFor(() => {
      expect(reactItem.style.transform).toMatch(/^(none)?$/)
      expect(nextItem.style.transform).toMatch(/^(none)?$/)
      expect(reactIconLayer.style.transform).toMatch(/^(none)?$/)
    })
  })

  it('does not apply cursor parallax on coarse/touch pointers or touch events', async () => {
    allowMotion()
    const { container, group } = renderSkillParallax()
    const reactItem = container.querySelector<HTMLElement>('[data-skill-item="react"]')!

    fireEvent.pointerMove(group, EDGE)
    await settle()

    expect(reactItem.style.transform).toMatch(/^(none)?$/)
  })

  it('ignores touch pointermove events even on a fine-pointer device', async () => {
    useFinePointerDevice()
    allowMotion()
    const { container, group } = renderSkillParallax()
    const reactItem = container.querySelector<HTMLElement>('[data-skill-item="react"]')!

    fireEvent.pointerMove(group, { ...EDGE, pointerType: 'touch' })
    await settle()

    expect(reactItem.style.transform).toMatch(/^(none)?$/)
  })

  it('disables cursor parallax when enableCursorParallax is false (compact layout)', async () => {
    useFinePointerDevice()
    allowMotion()
    const { container, group } = renderSkillParallax({ enableCursorParallax: false })
    const reactItem = container.querySelector<HTMLElement>('[data-skill-item="react"]')!

    fireEvent.pointerMove(group, EDGE)
    await settle()

    expect(reactItem.style.transform).toMatch(/^(none)?$/)
    // Scroll parallax layer still mounts on compact / all devices when motion is enabled.
    expect(container.querySelectorAll('[data-skill-scroll]')).toHaveLength(SAMPLE_SKILLS.length)
  })

  it('dims siblings, brightens label, and lifts/scales the icon on hover', async () => {
    useFinePointerDevice()
    allowMotion()
    const { container } = renderSkillParallax()

    const reactItem = container.querySelector<HTMLElement>('[data-skill-item="react"]')!
    const tsItem = container.querySelector<HTMLElement>('[data-skill-item="ts"]')!
    const reactLabel = screen.getByText('React')
    const reactIconHover = container.querySelector<HTMLElement>('[data-skill-icon-hover="react"]')!

    expect(reactLabel.className).toContain('text-paper/85')
    expect(tsItem).not.toHaveAttribute('data-dimmed')

    fireEvent.pointerEnter(reactItem, { pointerType: 'mouse' })

    expect(reactItem).not.toHaveAttribute('data-dimmed')
    expect(tsItem).toHaveAttribute('data-dimmed', 'true')
    expect(tsItem.className).toContain('opacity-55')
    expect(reactLabel.className).toContain('text-magenta')
    expect(reactLabel.className).not.toContain('text-paper/85')

    await waitFor(() => {
      expect(reactIconHover.style.transform).toMatch(/scale\(1\.0/)
    })

    fireEvent.pointerLeave(reactItem, { pointerType: 'mouse' })

    expect(tsItem).not.toHaveAttribute('data-dimmed')
    expect(reactLabel.className).toContain('text-paper/85')

    await waitFor(() => {
      expect(reactIconHover.style.transform).toMatch(/^(none)?$/)
    })
  })
})

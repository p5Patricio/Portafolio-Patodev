import { describe, expect, it, vi, afterEach } from 'vitest'
import { fireEvent } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { useReducedMotion } from 'framer-motion'
import { renderWithProviders } from '../../test-utils'
import MotionProvider from '../MotionProvider'
import CircularText from '../CircularText'

vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('framer-motion')>()
  return { ...actual, useReducedMotion: vi.fn(actual.useReducedMotion) }
})

const settle = () => new Promise((resolve) => setTimeout(resolve, 60))

describe('CircularText', () => {
  afterEach(() => {
    vi.mocked(useReducedMotion).mockReset()
  })

  it('renders under LazyMotion strict with aria-hidden and no focusable elements', () => {
    const { container } = renderWithProviders(
      <MotionProvider>
        <CircularText
          preset="badge"
          text="PATO DEV*SOFTWARE ENGINEER*"
          color="var(--color-paper)"
          ringColor="var(--color-paper)"
          center="arrow"
          draggable
        />
      </MotionProvider>,
    )

    const root = container.querySelector('[data-circular-text]') as HTMLElement
    expect(root).not.toBeNull()
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root.textContent).toBe('PATO DEV*SOFTWARE ENGINEER*')
    expect(root.querySelectorAll('a, button, input, select, textarea, [tabindex]')).toHaveLength(0)
    expect(root.querySelector('svg')).not.toBeNull()
    expect(root.style.color).toBe('var(--color-paper)')
  })

  it('uses touch-action: pan-y when draggable so touch page scrolling is preserved', () => {
    const { container } = renderWithProviders(
      <MotionProvider>
        <CircularText text="DRAG TEST*" draggable />
      </MotionProvider>,
    )

    const root = container.querySelector('[data-circular-text]') as HTMLElement
    expect(root.style.touchAction).toBe('pan-y')
  })

  it('omits the center icon when center is none and allows children to override center', () => {
    const { container, rerender } = renderWithProviders(
      <MotionProvider>
        <CircularText text="TEST*" center="none" />
      </MotionProvider>,
    )

    expect(container.querySelector('[data-circular-text] svg')).toBeNull()

    rerender(
      <MotionProvider>
        <CircularText text="TEST*" center="arrow">
          <span data-testid="custom-center">OK</span>
        </CircularText>
      </MotionProvider>,
    )

    expect(container.querySelector('[data-testid="custom-center"]')).not.toBeNull()
    expect(container.querySelector('[data-circular-text] svg')).toBeNull()
  })

  it('stays static under prefers-reduced-motion (no tilt or drag spin)', async () => {
    vi.mocked(useReducedMotion).mockReturnValue(true)

    const { container } = renderWithProviders(
      <MotionProvider>
        <CircularText text="STATIC*" hoverTilt={20} tilt={30} draggable />
      </MotionProvider>,
    )

    const root = container.querySelector('[data-circular-text]') as HTMLElement
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 200,
      bottom: 200,
      width: 200,
      height: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect)

    fireEvent.pointerEnter(root, { pointerType: 'mouse' })
    fireEvent.pointerMove(root, { clientX: 200, clientY: 200, pointerType: 'mouse' })
    fireEvent.pointerDown(root, { clientX: 150, clientY: 100, button: 0, pointerType: 'mouse' })
    fireEvent.pointerMove(root, { clientX: 100, clientY: 180, pointerType: 'mouse' })
    fireEvent.pointerUp(root, { clientX: 100, clientY: 180, pointerType: 'mouse' })
    await settle()

    const tiltWrapper = root.firstElementChild as HTMLElement
    expect(tiltWrapper.style.transform).toMatch(/^(none)?$/)
  })

  it('prerenders cleanly with renderToString without touching window or document', () => {
    vi.mocked(useReducedMotion).mockReturnValue(null)
    const html = renderToString(
      <MotionProvider>
        <CircularText preset="badge" text="SSR SAFE*" color="var(--color-paper)" />
      </MotionProvider>,
    )

    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('data-circular-text=""')
    expect(html).toContain('<svg')
  })
})

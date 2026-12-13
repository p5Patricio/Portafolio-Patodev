import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const lenis = vi.hoisted(() => ({
  instances: [] as { scrollTo: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; start: ReturnType<typeof vi.fn>; destroy: ReturnType<typeof vi.fn> }[],
}))

vi.mock('lenis', () => ({
  default: vi.fn().mockImplementation(function () {
    const instance = { scrollTo: vi.fn(), stop: vi.fn(), start: vi.fn(), destroy: vi.fn() }
    lenis.instances.push(instance)
    return instance
  }),
}))

import { scrollToTarget, setScrollLocked, startSmoothScroll } from '../smoothScroll'

function setReducedMotion(reduce: boolean) {
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) => ({ matches: reduce && query.includes('reduce'), media: query }) as MediaQueryList
  )
}

describe('smooth scroll', () => {
  let stop: () => void = () => {}
  const original = window.matchMedia

  beforeEach(() => {
    lenis.instances.length = 0
    window.matchMedia = vi.fn() as unknown as typeof window.matchMedia
    document.body.innerHTML = '<a href="#work">Work</a><a href="#main-content">Skip</a><section id="work"></section>'
  })

  afterEach(() => {
    stop()
    stop = () => {}
    window.matchMedia = original
    document.body.style.overflow = ''
    history.replaceState(null, '', '/')
  })

  it('keeps native scrolling under reduced motion', () => {
    setReducedMotion(true)
    stop = startSmoothScroll()
    expect(lenis.instances).toHaveLength(0)

    const scrollTo = vi.mocked(window.scrollTo)
    scrollToTarget(0, { immediate: true })
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' })

    setScrollLocked(true)
    expect(document.body.style.overflow).toBe('hidden')
    setScrollLocked(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('eases scripted scrolls and in-page anchors through Lenis', () => {
    setReducedMotion(false)
    stop = startSmoothScroll()
    const [instance] = lenis.instances
    const section = document.getElementById('work')!

    scrollToTarget(section)
    expect(instance.scrollTo).toHaveBeenCalledWith(section, { immediate: false, force: true })

    const link = document.querySelector<HTMLAnchorElement>('a[href="#work"]')!
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    expect(instance.scrollTo).toHaveBeenLastCalledWith(section, { force: true })
    expect(location.hash).toBe('#work')
  })

  it('leaves the skip link to the browser so focus moves with it', () => {
    setReducedMotion(false)
    stop = startSmoothScroll()
    const skip = document.querySelector<HTMLAnchorElement>('a[href="#main-content"]')!
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    skip.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(false)
  })

  it('pauses the eased scroll while locked and tears down cleanly', () => {
    setReducedMotion(false)
    stop = startSmoothScroll()
    const [instance] = lenis.instances

    setScrollLocked(true)
    expect(instance.stop).toHaveBeenCalled()
    setScrollLocked(false)
    expect(instance.start).toHaveBeenCalled()

    stop()
    stop = () => {}
    expect(instance.destroy).toHaveBeenCalled()
  })
})

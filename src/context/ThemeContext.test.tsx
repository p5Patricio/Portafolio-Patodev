import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { THEME_STORAGE_KEY, ThemeProvider, useTheme } from './ThemeContext'

function ThemeProbe() {
  const { theme, setTheme, toggleTheme } = useTheme()
  return (
    <div>
      <span data-testid="theme-value">{theme}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle
      </button>
      <button type="button" onClick={() => setTheme('light')}>
        Set light
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        Set dark
      </button>
    </div>
  )
}

function createMatchMediaController(initialMatches = false) {
  let matches = initialMatches
  const listeners = new Set<(event: MediaQueryListEvent) => void>()

  const spy = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    matches: query.includes('prefers-color-scheme: light') ? matches : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === 'function') listeners.add(listener as (event: MediaQueryListEvent) => void)
    },
    removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === 'function') listeners.delete(listener as (event: MediaQueryListEvent) => void)
    },
    dispatchEvent: vi.fn(),
  }))

  return {
    spy,
    emit(nextMatches: boolean) {
      matches = nextMatches
      const event = { matches: nextMatches, media: '(prefers-color-scheme: light)' } as MediaQueryListEvent
      for (const listener of [...listeners]) listener(event)
    },
  }
}

describe('ThemeContext', () => {
  let metaThemeColor: HTMLMetaElement

  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    metaThemeColor = document.createElement('meta')
    metaThemeColor.setAttribute('name', 'theme-color')
    metaThemeColor.setAttribute('content', '#0e1014')
    document.head.appendChild(metaThemeColor)
  })

  afterEach(() => {
    metaThemeColor.remove()
    delete document.documentElement.dataset.theme
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('defaults to dark when data-theme is unset', () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(metaThemeColor).toHaveAttribute('content', '#0e1014')
  })

  it('reads the initial theme from html[data-theme]', () => {
    document.documentElement.dataset.theme = 'light'

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(metaThemeColor).toHaveAttribute('content', '#f4f1ea')
  })

  it('persists theme changes to localStorage and updates data-theme and theme-color meta', async () => {
    const user = userEvent.setup()

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Toggle' }))

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(metaThemeColor).toHaveAttribute('content', '#f4f1ea')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')

    await user.click(screen.getByRole('button', { name: 'Set dark' }))

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(metaThemeColor).toHaveAttribute('content', '#0e1014')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('follows live prefers-color-scheme changes until the visitor picks a theme', async () => {
    const user = userEvent.setup()
    const media = createMatchMediaController(false)

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )

    act(() => {
      media.emit(true)
    })

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(metaThemeColor).toHaveAttribute('content', '#f4f1ea')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()

    // Explicit user choice locks the theme against subsequent OS changes.
    await user.click(screen.getByRole('button', { name: 'Set dark' }))
    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark')

    act(() => {
      media.emit(true)
    })

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark')
  })

  it('ignores OS prefers-color-scheme changes when a stored preference already exists', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    const media = createMatchMediaController(false)

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )

    act(() => {
      media.emit(true)
    })

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark')
  })

  it('throws when useTheme is called outside ThemeProvider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<ThemeProbe />)).toThrow(/ThemeProvider/)
    spy.mockRestore()
  })
})

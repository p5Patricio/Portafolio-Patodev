import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type Theme = 'dark' | 'light'

export const THEME_STORAGE_KEY = 'portfolio:theme'

/**
 * TypeScript mirror of the CSS colour tokens declared in `src/index.css`
 * (`@theme` for dark, `:root[data-theme="light"]` for light) for JS/canvas
 * consumers such as TechTitle, LikeButton/PulseHeart, ClickSpark, and
 * `meta[name="theme-color"]`. Keep in sync with `src/index.css`.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const THEME_COLORS: Record<
  Theme,
  {
    ink: string
    surface: string
    line: string
    paper: string
    muted: string
    sky: string
    beak: string
    coral: string
    magenta: string
    techTitle: string
  }
> = {
  dark: {
    ink: '#0e1014',
    surface: '#15181d',
    line: '#262a31',
    paper: '#edeae2',
    muted: '#8a8f98',
    sky: '#00c6fd',
    beak: '#ffdf3a',
    coral: '#fe4548',
    magenta: '#ff4c5e',
    techTitle: '#ffffff',
  },
  light: {
    ink: '#f4f1ea',
    surface: '#ebe7de',
    line: '#d5d0c5',
    paper: '#14171c',
    muted: '#5b616b',
    sky: '#006d99',
    beak: '#826200',
    coral: '#c62a2d',
    magenta: '#c42b47',
    techTitle: '#14171c',
  },
}

type ThemeContextValue = {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readInitialTheme(): Theme {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function hasStoredPreference(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'dark' || stored === 'light'
  } catch {
    return false
  }
}

function applyThemeToDocument(theme: Theme): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', THEME_COLORS[theme].ink)
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readInitialTheme)
  const hasUserChoiceRef = useRef(false)

  useEffect(() => {
    applyThemeToDocument(theme)
  }, [theme])

  useEffect(() => {
    if (hasStoredPreference()) {
      hasUserChoiceRef.current = true
    }

    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = (event: MediaQueryListEvent) => {
      if (hasUserChoiceRef.current || hasStoredPreference()) return
      const next: Theme = event.matches ? 'light' : 'dark'
      applyThemeToDocument(next)
      setThemeState(next)
    }

    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])

  const setTheme = useCallback((next: Theme) => {
    hasUserChoiceRef.current = true
    applyThemeToDocument(next)
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch {
        // Storage unavailable (private mode or quota); keep in-memory state.
      }
    }
    setThemeState(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [theme, setTheme])

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}

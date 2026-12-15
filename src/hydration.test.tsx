import { afterEach, describe, expect, it, vi } from 'vitest'
import { waitFor } from '@testing-library/react'
import { act, type ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext'
import { ThemeProvider } from './context/ThemeContext'
import MotionProvider from './components/MotionProvider'
import LikeButton from './components/LikeButton'
import ThemeToggle from './components/ThemeToggle'

const wrap = (ui: ReactElement) => (
  <MemoryRouter>
    <ThemeProvider>
      <LanguageProvider>
        <MotionProvider>{ui}</MotionProvider>
      </LanguageProvider>
    </ThemeProvider>
  </MemoryRouter>
)

/** Prerender with no stored state (like the build), then hydrate in a
 *  browser that has state stored, and collect hydration errors. */
async function hydrateWithStoredState(ui: ReactElement, stored: Record<string, string>, htmlTheme?: 'light') {
  const html = renderToString(wrap(ui))
  Object.entries(stored).forEach(([key, value]) => localStorage.setItem(key, value))
  // index.html's inline script stamps the stored theme on <html> before hydration.
  if (htmlTheme) document.documentElement.dataset.theme = htmlTheme
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.appendChild(container)
  const errors: unknown[] = []
  await act(async () => {
    hydrateRoot(container, wrap(ui), { onRecoverableError: (error) => errors.push(error) })
  })
  return { container, errors }
}

describe('hydration with stored visitor state', () => {
  afterEach(() => {
    localStorage.clear()
    document.body.innerHTML = ''
    delete document.documentElement.dataset.theme
    vi.unstubAllGlobals()
  })

  it('hydrates the like capsule without a mismatch for a visitor who liked, then shows the thanks', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ count: 3 }) }))
    const { container, errors } = await hydrateWithStoredState(<LikeButton />, { 'portfolio:liked': '1' })
    expect(errors).toEqual([])
    await waitFor(() => expect(container.textContent).toContain('¡Gracias!'))
  })

  it('hydrates the theme toggle without a mismatch for a visitor who chose light, then shows the moon', async () => {
    const { container, errors } = await hydrateWithStoredState(<ThemeToggle />, { 'portfolio:theme': 'light' }, 'light')
    expect(errors).toEqual([])
    // The icon swap animates out the sun first.
    await waitFor(() => expect(container.querySelector('.lucide-moon')).not.toBeNull())
  })
})

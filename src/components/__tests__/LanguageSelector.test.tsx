import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../test-utils'
import LanguageSelector from '../LanguageSelector'

describe('LanguageSelector', () => {
  it('renders both language options', () => {
    renderWithProviders(<LanguageSelector />)
    expect(screen.getByRole('button', { name: /es/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /en/i })).toBeInTheDocument()
  })

  it('toggles language on click', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LanguageSelector />)

    const enBtn = screen.getByRole('button', { name: /en/i })
    await user.click(enBtn)

    // After switching to EN, the aria-pressed state should update
    expect(enBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('has correct initial active state', () => {
    renderWithProviders(<LanguageSelector />)
    const esBtn = screen.getByRole('button', { name: /es/i })
    expect(esBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('gives each option a real 44px target in touch mode, without overlapping hit areas', () => {
    renderWithProviders(<LanguageSelector touch />)
    for (const name of [/^es$/i, /^en$/i]) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveClass('min-h-11', 'min-w-9')
      expect(button.className).not.toContain('before:-inset-4')
    }
  })

  it('keeps the compact label with an expanded invisible hit area by default', () => {
    renderWithProviders(<LanguageSelector />)
    expect(screen.getByRole('button', { name: /^es$/i }).className).toContain('before:-inset-4')
  })
})

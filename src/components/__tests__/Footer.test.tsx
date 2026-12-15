import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import Footer from '../Footer'

describe('Footer', () => {
  it('shows each competitive rank with its badge, rank name and game', () => {
    render(<Footer backToTopLabel="Volver arriba" backToTopHref="#inicio" />)
    const list = screen.getByRole('list', { name: 'Competitive ranks' })
    const items = within(list).getAllByRole('listitem')
    expect(items.map((li) => li.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Master · , Overwatch 2',
      'Champion · , Rocket League',
    ])
    expect(items.map((li) => li.querySelector('img')?.getAttribute('src'))).toEqual([
      '/ranks/overwatch-master.webp',
      '/ranks/rocket-league-champion.webp',
    ])
  })

  it('shows the rank badges in full colour and only brightens them on hover, without moving them', () => {
    render(<Footer backToTopLabel="Volver arriba" backToTopHref="#inicio" />)
    const items = screen.getAllByRole('listitem')
    items.forEach((li) => {
      expect(li.className).not.toMatch(/opacity/)
      const icon = li.querySelector('img') as HTMLImageElement
      expect(icon.className).toMatch(/group-hover:brightness-125/)
      expect(icon.className).not.toMatch(/scale|translate/)
    })
  })

  it('keeps the copyright and the back-to-top link', () => {
    render(<Footer backToTopLabel="Volver arriba" backToTopHref="#inicio" />)
    expect(screen.getByText(/© \d{4} Patricio García/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Volver arriba/ })).toHaveAttribute('href', '#inicio')
  })
})

import { describe, expect, it, vi } from 'vitest'
import { fireEvent } from '@testing-library/react'
import { render, screen } from '@blacksmith/test-utils'
import { PageCard } from './page-card'

function renderCard(onMenu = vi.fn()) {
  render(
    <PageCard
      to="/apps/uptime"
      title="Uptime"
      titleAfter="Suspended"
      description="How the portal answered"
      footer="Version 1.2.0"
      end={<button onClick={onMenu}>More</button>}
    />,
  )
  return onMenu
}

describe('PageCard', () => {
  it('should be a link by its name to where it goes, with its words under it', () => {
    renderCard()

    expect(screen.getByRole('link', { name: 'Uptime' })).toHaveAttribute('href', '/apps/uptime')
    expect(screen.getByText('How the portal answered')).toBeInTheDocument()
    expect(screen.getByText('Version 1.2.0')).toBeInTheDocument()
    expect(screen.getByText('Suspended')).toBeInTheDocument()
  })

  it('should keep its corner button a button of its own, outside the link', () => {
    const onMenu = renderCard()

    const button = screen.getByRole('button', { name: 'More' })
    expect(screen.getByRole('link', { name: 'Uptime' })).not.toContainElement(button)
    fireEvent.click(button)
    expect(onMenu).toHaveBeenCalled()
  })
})

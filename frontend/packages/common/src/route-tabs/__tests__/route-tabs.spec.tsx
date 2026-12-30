import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { PlaceScope, type Place } from '../../place'
import { RouteTabs } from '../route-tabs'

const TABS = [
  { label: 'Backlog', href: '/p/backlog' },
  { label: 'Sprints', href: '/p/sprints' },
]

describe('RouteTabs', () => {
  it('should follow and move the place a studio tab keeps its pages in, not the app address', async () => {
    const place: Place = { pathname: '/p/sprints', go: vi.fn(), inPlace: true }
    render(
      <PlaceScope place={place}>
        <RouteTabs tabs={TABS} ariaLabel="Work" />
      </PlaceScope>,
    )

    expect(screen.getByRole('tab', { name: 'Sprints' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('tab', { name: 'Backlog' }))

    expect(place.go).toHaveBeenCalledWith('/p/backlog')
  })
})

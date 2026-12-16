import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderRoute } from '@blacksmith/test-utils'
import type { RailEntry } from '../../utils'
import { PhoneRailBar } from '../phone-rail-bar'

const entries: RailEntry[] = ['Home', 'Work', 'Docs', 'Infrastructures', 'Security', 'Settings'].map((label, i) => ({
  key: label,
  label,
  shortLabel: label === 'Infrastructures' ? 'Infra' : undefined,
  icon: null,
  href: `/${label.toLowerCase()}`,
  isActive: i === 5,
}))

describe('PhoneRailBar', () => {
  it('should show four tabs and More, which opens the rest with the account at its foot', async () => {
    const { user } = renderRoute(
      [
        {
          path: '/settings',
          element: <PhoneRailBar label="Pages" entries={entries} moreFoot={<span>Account</span>} />,
        },
      ],
      {
        initialEntries: ['/settings'],
      },
    )
    const bar = screen.getByRole('navigation', { name: 'Pages' })
    expect(bar.querySelectorAll('a')).toHaveLength(4)
    expect(screen.getByRole('link', { name: 'Infrastructures' })).toHaveTextContent('Infra')
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'More' }))

    expect(await screen.findByRole('navigation', { name: 'More pages' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Settings/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Account')).toBeInTheDocument()
  })
})

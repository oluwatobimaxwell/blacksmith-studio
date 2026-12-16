import { describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { useTransitionNavigate } from '../use-transition-navigate'

const seen: boolean[] = []

function Page() {
  const { isPending, navigate } = useTransitionNavigate()
  const { pathname } = useLocation()
  seen.push(isPending)
  return (
    <button type="button" onClick={() => navigate('/next')}>
      {pathname}
    </button>
  )
}

describe('useTransitionNavigate', () => {
  it('should go to the page as a transition, pending until it is shown', async () => {
    const router = createMemoryRouter([{ path: '*', element: <Page /> }], { initialEntries: ['/start'] })
    render(<RouterProvider router={router} />)

    await act(async () => screen.getByRole('button').click())

    expect(screen.getByRole('button')).toHaveTextContent('/next')
    expect(seen).toContain(true)
    expect(seen.at(-1)).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { useTransitionGo, useTransitionPending } from '@/shared/hooks'
import { TransitionNavigateProvider } from '../transition-navigate-provider'

const pending: boolean[] = []

function Page() {
  const { pathname } = useLocation()
  const go = useTransitionGo()
  pending.push(useTransitionPending())
  return (
    <button type="button" aria-label={pathname} onClick={() => go('/next')}>
      Next
    </button>
  )
}

describe('TransitionNavigateProvider', () => {
  it('should go as a transition under the provider, pending until the page is shown', async () => {
    const router = createMemoryRouter(
      [
        {
          path: '*',
          element: (
            <TransitionNavigateProvider>
              <Page />
            </TransitionNavigateProvider>
          ),
        },
      ],
      { initialEntries: ['/start'] },
    )
    render(<RouterProvider router={router} />)

    await act(async () => screen.getByRole('button').click())

    expect(screen.getByRole('button', { name: '/next' })).toBeInTheDocument()
    expect(pending).toContain(true)
    expect(pending.at(-1)).toBe(false)
  })
})

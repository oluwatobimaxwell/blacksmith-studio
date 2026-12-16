/**
 * What a route shows when it cannot render.
 *
 * The failure this exists for is the least alarming one: a tab open
 * since before the last deploy asks for a file the deploy replaced,
 * and the route it was navigating to fails to load. Nothing is
 * broken. Telling that reader "something went wrong" over a bug that
 * does not exist teaches them to distrust the app.
 */
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderRoute } from '@blacksmith/test-utils'
import { RouteErrorBoundary } from '../route-error-boundary'

function renderWithError(error: unknown) {
  return renderRoute(
    [
      {
        path: '/',
        element: <div>the page</div>,
        loader: () => {
          throw error
        },
        errorElement: <RouteErrorBoundary />,
      },
    ],
    { initialEntries: ['/'] },
  )
}

describe('RouteErrorBoundary', () => {
  it('should offer a reload when the tab is behind a deploy', async () => {
    renderWithError(new TypeError('Failed to fetch dynamically imported module: /assets/x-B7dK2p.js'))

    expect(await screen.findByText(/newer version of Blacksmith/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /reload the page/i })).toBeInTheDocument()
  })

  it('should not call a deploy a fault', async () => {
    // The reader did nothing wrong and neither did we. "Something
    // went wrong" over a stale chunk is a lie that costs trust.
    renderWithError(new TypeError('error loading dynamically imported module'))

    await screen.findByText(/newer version of Blacksmith/i)
    expect(screen.queryByText(/something went wrong/i)).toBeNull()
  })

  it('should reload the page when asked to', async () => {
    const reload = vi.fn()
    const original = window.location
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...original, reload },
    })

    const { user } = renderWithError(new TypeError('Failed to fetch dynamically imported module: /x.js'))
    await user.click(await screen.findByRole('button', { name: /reload the page/i }))

    expect(reload).toHaveBeenCalled()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: original,
    })
  })

  it('should lead with the status when the router answered', async () => {
    renderWithError(new Response('', { status: 404, statusText: 'Not Found' }))

    expect(await screen.findByText(/404/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /go back/i })).toBeInTheDocument()
  })

  it('should own an ordinary crash and keep the evidence', async () => {
    renderWithError(new Error('reading count of undefined'))

    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument()
    // For the person about to describe this to us.
    expect(screen.getByText('reading count of undefined')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /reload the page/i })).toBeInTheDocument()
  })
})

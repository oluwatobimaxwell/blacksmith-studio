/**
 * The popup that finishes the handshake.
 *
 * A GitHub code is single-use. Asking for the same one twice gets the
 * second request refused — "the code passed is incorrect or expired"
 * — and whichever of the two lands last is the answer the reader is
 * shown, so a connection that worked reports itself as failed about
 * half the time. In development every effect runs twice, which made
 * that coin flip the first thing a new apprentice met.
 *
 * Mounted by hand rather than through the shared `render`, because
 * the thing under test only happens outside `act()`: inside it React
 * runs a mount effect once, and the double run this exists to survive
 * never occurs.
 */
import { StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useGithubCallback } from './use-github-callback'

function Harness() {
  const { status } = useGithubCallback()
  return <output data-testid="status">{status}</output>
}

let connectCalls: number
let mounted: { root: Root; container: HTMLElement } | null = null

function mount(entry: string) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  root.render(
    <StrictMode>
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: {
              queries: { retry: false },
              mutations: { retry: 0 },
            },
          })
        }
      >
        <MemoryRouter initialEntries={[entry]}>
          <Harness />
        </MemoryRouter>
      </QueryClientProvider>
    </StrictMode>,
  )
  mounted = { root, container }
  return container
}

beforeEach(() => {
  connectCalls = 0
  // React only double-invokes mount effects when it is not being
  // driven by `act()`, which is what the browser does and what this
  // has to reproduce.
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = false
  vi.stubGlobal('close', vi.fn())
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input)
      if (url.includes('/api/github/connect/')) connectCalls += 1
      // A round trip, however short. Settling inside the same
      // microtask as the call leaves the mutation resolved before
      // anything is listening, which is a shape the network cannot
      // produce and this is not trying to test.
      await new Promise((resolve) => setTimeout(resolve, 20))
      return new Response(JSON.stringify({ id: 'c1' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  mounted?.root.unmount()
  mounted?.container.remove()
  mounted = null
  vi.unstubAllGlobals()
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
})

describe('useGithubCallback', () => {
  it('should exchange the code once, however often the effect runs', async () => {
    const container = mount('/auth/github/callback?code=abc123&state=signed')

    // Both halves, and the second is the one a ref guard gets wrong:
    // asking once is no good if the answer arrives for a mount
    // nobody is watching any more.
    await waitFor(() => {
      expect(container.textContent).toContain('success')
    })
    expect(connectCalls).toBe(1)
  })

  it('should refuse to start without both halves of the handshake', async () => {
    const container = mount('/auth/github/callback?code=abc123')

    await waitFor(() => {
      expect(container.textContent).toContain('error')
    })
    expect(connectCalls).toBe(0)
  })
})

import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

const useChannelEvent = vi.hoisted(() => vi.fn())

vi.mock('../../realtime', () => ({ useChannelEvent }))

const { useReadAgainOn } = await import('../use-read-again-on')

function setup() {
  const queryClient = new QueryClient()
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  renderHook(() => useReadAgainOn('user', 7, 'notice', ['count'], { project_id: 'p1' }), { wrapper })
  const [kind, id, eventType, options] = useChannelEvent.mock.calls.at(-1)!
  return { kind, id, eventType, options, invalidate }
}

describe('useReadAgainOn', () => {
  it('should listen to the event on the channel it is given', () => {
    const { kind, id, eventType, options } = setup()

    expect([kind, id, eventType, options.where]).toEqual(['user', 7, 'notice', { project_id: 'p1' }])
  })

  it('should read the query again on a message and after a rejoin', () => {
    const { options, invalidate } = setup()

    options.onMessage({ action: 'read' })
    options.onRejoin()

    const once = [{ queryKey: ['count'] }, { cancelRefetch: false }]
    expect(invalidate.mock.calls).toEqual([once, once])
  })
})

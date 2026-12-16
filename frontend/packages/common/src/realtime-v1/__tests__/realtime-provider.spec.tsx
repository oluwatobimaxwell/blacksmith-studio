import { render, renderHook, act } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { ReactNode } from 'react'

const sent: unknown[] = []
const closed = { count: 0 }
let capturedOnFrame: ((frame: unknown) => void) | undefined
let capturedOnOpen: (() => void) | undefined

// Stub the transport, not the bookkeeping. What is worth testing here
// is refcounting and resubscription — partysocket's retry loop is its
// own concern and already tested upstream.
vi.mock('../connection', () => ({
  RealtimeConnection: class {
    constructor(options: { onFrame: (f: unknown) => void; onOpen?: () => void }) {
      capturedOnFrame = options.onFrame
      capturedOnOpen = options.onOpen
    }
    open() {}
    send(payload: unknown) {
      sent.push(payload)
    }
    close() {
      closed.count += 1
    }
  },
}))

vi.mock('@blacksmith/api', () => ({
  getAccessToken: () => 'jwt',
  subscribeTokens: () => () => {},
  buildWsUrl: (p: string) => `ws://test${p}`,
}))

const { RealtimeProvider } = await import('../realtime-provider')
const { useSubscription } = await import('../use-subscription')

const wrapper = ({ children }: { children: ReactNode }) => <RealtimeProvider>{children}</RealtimeProvider>

const actions = () => sent.map((s) => s as { action: string; id: string })

describe('RealtimeProvider subscriptions', () => {
  beforeEach(() => {
    sent.length = 0
    closed.count = 0
  })

  it('should subscribe once when two components want the same stream', () => {
    // The exact case that used to open a second socket: the task page
    // asking for a project the layout already held.
    const { unmount } = renderHook(
      () => {
        useSubscription('project', 'p1', () => {})
        useSubscription('project', 'p1', () => {})
      },
      { wrapper },
    )
    // The socket opens after mount, which is when held subscriptions
    // are actually sent — see the note in `acquire`.
    act(() => {
      capturedOnOpen?.()
    })

    expect(actions().filter((a) => a.action === 'subscribe')).toHaveLength(1)
    unmount()
  })

  it('should only unsubscribe when the last holder releases', () => {
    function Holder() {
      useSubscription('project', 'p1', () => {})
      return null
    }
    const { rerender } = render(
      <RealtimeProvider>
        <Holder />
        <Holder />
      </RealtimeProvider>,
    )

    rerender(
      <RealtimeProvider>
        <Holder />
      </RealtimeProvider>,
    )
    // One holder left — nothing should have left the group yet.
    expect(actions().some((a) => a.action === 'unsubscribe')).toBe(false)

    // Last one goes, provider still mounted. Unmounting everything
    // would prove nothing: the connection closes with it, and the
    // server discards a disconnected channel's groups anyway.
    rerender(<RealtimeProvider />)
    expect(actions().some((a) => a.action === 'unsubscribe')).toBe(true)
  })

  it('should re-send every held subscription when the socket reopens', () => {
    // A reconnected socket used to come back subscribed to nothing.
    renderHook(
      () => {
        useSubscription('project', 'p1', () => {})
        useSubscription('inbox', '42', () => {})
      },
      { wrapper },
    )
    sent.length = 0

    act(() => {
      capturedOnOpen?.()
    })

    const ids = actions()
      .filter((a) => a.action === 'subscribe')
      .map((a) => a.id)
      .sort()
    expect(ids).toEqual(['42', 'p1'])
  })

  it('should hand events to every listener', () => {
    const seen: string[] = []
    renderHook(
      () => {
        useSubscription('project', 'p1', (e) => seen.push(`a:${e.type}`))
        useSubscription('project', 'p1', (e) => seen.push(`b:${e.type}`))
      },
      { wrapper },
    )

    act(() => {
      capturedOnFrame?.({
        kind: 'event',
        event: { type: 'sprint.event' },
      })
    })

    // Both listeners hear it, off one subscription.
    expect(seen).toEqual(['a:sprint.event', 'b:sprint.event'])
  })

  it('should not subscribe without an id', () => {
    renderHook(() => useSubscription('project', undefined, () => {}), { wrapper })

    expect(actions()).toHaveLength(0)
  })
})

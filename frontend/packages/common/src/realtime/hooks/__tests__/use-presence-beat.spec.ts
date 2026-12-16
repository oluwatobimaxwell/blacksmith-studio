import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { ConnectionStatus } from '../../types'
import type { RealtimeClient } from '../../realtime-client'
import { usePresenceBeat } from '../use-presence-beat'
import { BEAT_MS, IDLE_MS } from '../../utils/presence'

function fakeClient(status: ConnectionStatus = 'open') {
  const changes = new Set<() => void>()
  const client = {
    status,
    here: vi.fn().mockResolvedValue(undefined),
    getStatus: () => client.status,
    subscribeChanges: (listener: () => void) => {
      changes.add(listener)
      return () => changes.delete(listener)
    },
    become(next: ConnectionStatus) {
      client.status = next
      changes.forEach((listener) => listener())
    },
  }
  return client
}

function hide(isHidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('usePresenceBeat', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    hide(false)
  })

  it('should say here when a visible tab opens and on every beat while it is used', () => {
    const client = fakeClient()
    renderHook(() => usePresenceBeat(client as unknown as RealtimeClient))

    expect(client.here).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new Event('keydown'))
    vi.advanceTimersByTime(BEAT_MS)

    expect(client.here).toHaveBeenCalledTimes(2)
  })

  it('should say nothing while the tab is hidden', () => {
    hide(true)
    const client = fakeClient()
    renderHook(() => usePresenceBeat(client as unknown as RealtimeClient))
    vi.advanceTimersByTime(BEAT_MS * 3)

    expect(client.here).not.toHaveBeenCalled()
  })

  it('should stop once nobody has used the tab for a while', () => {
    const client = fakeClient()
    renderHook(() => usePresenceBeat(client as unknown as RealtimeClient))
    client.here.mockClear()

    vi.advanceTimersByTime(IDLE_MS + BEAT_MS)

    expect(client.here).toHaveBeenCalledTimes(IDLE_MS / BEAT_MS - 1)
  })

  it('should say here again when the tab comes back into view', () => {
    hide(true)
    const client = fakeClient()
    renderHook(() => usePresenceBeat(client as unknown as RealtimeClient))

    hide(false)

    expect(client.here).toHaveBeenCalledTimes(1)
  })

  it('should say here once the socket connects', () => {
    const client = fakeClient('connecting')
    renderHook(() => usePresenceBeat(client as unknown as RealtimeClient))
    expect(client.here).not.toHaveBeenCalled()

    client.become('open')

    expect(client.here).toHaveBeenCalledTimes(1)
  })
})

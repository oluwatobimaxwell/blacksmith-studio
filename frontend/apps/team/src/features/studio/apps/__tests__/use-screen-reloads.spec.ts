import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useScreenReloads } from '../hooks/use-screen-reloads'

const heard: { id?: string; onMessage?: () => void; where?: unknown } = {}

vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { Project: 'project' },
  EventType: { App: 'app' },
  useChannelEvent: (_kind: string, id: string, _event: string, options: typeof heard) => {
    heard.id = id
    heard.onMessage = options.onMessage
    heard.where = options.where
  },
}))
vi.mock('@/api/hooks/apps', () => ({ AppNews: { ScreensChanged: 'screens_changed' } }))
vi.mock('@/shared/hooks', () => ({ useCurrentProject: () => ({ projectId: 'p1' }) }))

describe('useScreenReloads', () => {
  it("should count the app's screen changes on its project's channel", () => {
    const { result } = renderHook(() => useScreenReloads('acme.roadmap.dev-1'))

    expect(heard.id).toBe('p1')
    expect(heard.where).toEqual({ action: 'screens_changed', app: 'acme.roadmap.dev-1' })
    act(() => heard.onMessage!())
    expect(result.current).toBe(1)
  })

  it('should listen to nothing while there is no app', () => {
    renderHook(() => useScreenReloads(''))

    expect(heard.id).toBe('')
  })
})

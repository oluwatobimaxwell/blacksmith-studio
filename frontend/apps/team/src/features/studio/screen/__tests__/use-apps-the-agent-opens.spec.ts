import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAppsTheAgentOpens } from '../hooks/use-apps-the-agent-opens'

const heard: { id?: string; onMessage?: (event: { app: string }) => void; where?: unknown } = {}

vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { Project: 'project' },
  EventType: { TaskLive: 'task_live' },
  useChannelEvent: (_kind: string, id: string, _event: string, options: typeof heard) => {
    heard.id = id
    heard.onMessage = options.onMessage
    heard.where = options.where
  },
}))

describe('useAppsTheAgentOpens', () => {
  it("should open the app's tab when the chat's agent opens it", () => {
    const open = vi.fn()
    renderHook(() => useAppsTheAgentOpens({ kind: 'session', projectId: 'p1', sessionId: 's1' }, open))

    expect(heard.id).toBe('p1')
    expect(heard.where).toEqual({ session_id: 's1', action: 'open_app' })
    heard.onMessage!({ app: 'acme.roadmap' })
    expect(open).toHaveBeenCalledWith('acme.roadmap')
  })

  it('should listen to nothing in a plain chat, which has no agent that opens apps', () => {
    renderHook(() => useAppsTheAgentOpens({ kind: 'chat', projectId: 'p1', chatId: 'c1' }, vi.fn()))

    expect(heard.id).toBe('')
  })
})

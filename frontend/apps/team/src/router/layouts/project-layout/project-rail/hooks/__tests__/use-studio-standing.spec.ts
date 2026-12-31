import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useStudioStanding } from '../use-studio-standing'

const { sessionsOf } = vi.hoisted(() => ({ sessionsOf: vi.fn() }))
vi.mock('@/api/hooks/project-sessions', () => ({ AGENT_SESSION_KIND: 'agent', useProjectSessions: sessionsOf }))

const working = { latest_run: { state: 'running', phase: 'replying', kind: 'session', end_asked_at: null } }

describe('useStudioStanding', () => {
  it('should say how the studio chats stand together, kept as the chats list keeps them', () => {
    sessionsOf.mockReturnValue({ sessions: [working] })

    const { result } = renderHook(() => useStudioStanding('p1'))

    expect(sessionsOf).toHaveBeenCalledWith('p1', 'agent')
    expect(result.current).toEqual({ tone: 'working', text: '1 chat working' })
  })
})

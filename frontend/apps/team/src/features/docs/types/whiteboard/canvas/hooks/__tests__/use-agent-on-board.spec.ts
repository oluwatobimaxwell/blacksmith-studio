import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { AGENT_QUIET_MS, type AgentBoardMessage } from '../../utils/agent-on-board'
import { useAgentOnBoard } from '../use-agent-on-board'

type Listener = { onMessage: (message: never) => void; where: { action: string } }
const listeners: Record<string, Listener> = {}
const heard = {
  get where() {
    return listeners.agent_board?.where
  },
  onMessage: (message: AgentBoardMessage) => listeners.agent_board!.onMessage(message as never),
}

vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { Project: 'project' },
  EventType: { Document: 'document' },
  useChannelEvent: (_kind: string, _id: string, _event: string, options: Listener) => {
    listeners[options.where.action] = options
  },
}))

const doc = { id: 'd1', project: 'p1' } as ProjectDocument
const CLAIM = { x: 10, y: 20, w: 300, h: 120 }

describe('useAgentOnBoard', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('should hear only the agent working on this board', () => {
    renderHook(() => useAgentOnBoard(doc, false, false))
    expect(heard.where).toEqual({ document_id: 'd1', action: 'agent_board' })
  })

  it('should show the agent as it starts, then where its write lands', () => {
    const { result } = renderHook(() => useAgentOnBoard(doc, false, false))
    expect(result.current).toBeNull()

    act(() => heard.onMessage({ claim: null }))
    expect(result.current).toEqual({ name: 'Agent', avatar: expect.any(String), claim: null })

    act(() => heard.onMessage({ claim: CLAIM }))
    expect(result.current).toEqual({ name: 'Agent', avatar: expect.any(String), claim: CLAIM })
  })

  it('should keep its claim through the start of its next write', () => {
    const { result } = renderHook(() => useAgentOnBoard(doc, false, false))
    act(() => heard.onMessage({ claim: CLAIM }))
    act(() => heard.onMessage({ claim: null }))
    expect(result.current?.claim).toEqual(CLAIM)
  })

  it('should let the agent go once it has been quiet a moment', () => {
    const { result } = renderHook(() => useAgentOnBoard(doc, false, false))
    act(() => heard.onMessage({ claim: CLAIM }))
    act(() => vi.advanceTimersByTime(AGENT_QUIET_MS - 1))
    act(() => heard.onMessage({ claim: null }))
    act(() => vi.advanceTimersByTime(AGENT_QUIET_MS - 1))
    expect(result.current).not.toBeNull()

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBeNull()
  })

  it('should show the agent for the whole of a turn asked from the board, before its first write', () => {
    const { result, rerender } = renderHook(({ working }) => useAgentOnBoard(doc, working, false), {
      initialProps: { working: false },
    })
    rerender({ working: true })
    expect(result.current).toEqual({ name: 'Agent', avatar: expect.any(String), claim: null, waiting: false })

    act(() => vi.advanceTimersByTime(AGENT_QUIET_MS * 3))
    expect(result.current).toEqual({ name: 'Agent', avatar: expect.any(String), claim: null, waiting: false })

    rerender({ working: false })
    expect(result.current).toBeNull()
  })

  it('should show where a write lands during the turn', () => {
    const { result } = renderHook(() => useAgentOnBoard(doc, true, false))
    act(() => heard.onMessage({ claim: CLAIM }))
    expect(result.current?.claim).toEqual(CLAIM)
  })

  it('should show the agent waiting to start while its turn has no machine yet', () => {
    const { result } = renderHook(() => useAgentOnBoard(doc, true, true))
    expect(result.current).toEqual({ name: 'Agent', avatar: expect.any(String), claim: null, waiting: true })
  })
})

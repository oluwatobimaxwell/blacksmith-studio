import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import type { AgentFailedMessage } from '../../utils/agent-failed'
import { useArtifactAsk } from '../use-artifact-ask'

const heard: { onMessage?: (message: AgentFailedMessage) => void; where?: unknown } = {}
const toast = vi.fn()
const ask = vi.fn()

vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { Project: 'project' },
  EventType: { Document: 'document' },
  useChannelEvent: (_kind: string, _id: string, _event: string, options: typeof heard) => {
    heard.onMessage = options.onMessage
    heard.where = options.where
  },
}))
vi.mock('@blacksmith/ui-kit', () => ({ useToast: () => toast }))
vi.mock('@/api/hooks/project-sessions', () => ({ useAskInArtifact: () => ({ ask }) }))

const doc = { id: 'd1', project: 'p1' } as ProjectDocument
const sent = () => ask.mock.calls[0]?.[2] as Callbacks<unknown>

describe('useArtifactAsk', () => {
  beforeEach(() => {
    toast.mockClear()
    ask.mockClear()
  })

  it('should send the request for this artifact and say the agent took it', () => {
    const { result } = renderHook(() => useArtifactAsk(doc))
    result.current!('Add a CDN')
    sent().onSuccess!({})

    expect(ask).toHaveBeenCalledWith('d1', 'Add a CDN', expect.anything())
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ intent: 'success' }))
  })

  it('should say why a request was refused', () => {
    const { result } = renderHook(() => useArtifactAsk(doc))
    result.current!('Add a CDN')
    sent().onError!(new Error('No credit left.'))

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ intent: 'danger', title: 'The agent could not take this' }),
    )
  })

  it('should say when the agent stopped on this artifact', () => {
    renderHook(() => useArtifactAsk(doc))
    heard.onMessage!({ reason: 'The sandbox would not start.' })

    expect(heard.where).toEqual({ document_id: 'd1', action: 'agent_failed' })
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: 'The sandbox would not start.' }))
  })

  it('should have nothing to ask before the artifact is read', () => {
    expect(renderHook(() => useArtifactAsk(undefined)).result.current).toBeUndefined()
  })
})

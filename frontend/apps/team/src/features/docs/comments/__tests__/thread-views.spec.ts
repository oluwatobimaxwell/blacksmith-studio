import { describe, expect, it, vi } from 'vitest'
import type { ArtifactThread } from '@blacksmith/api'
import { threadViews } from '../utils/thread-views'

const at = '2026-12-12T10:00:00Z'
const actor = (name: string) => ({ id: name, kind: 'user', name, initials: '', avatar_url: '', email: '', role: '' })

function thread(overrides: Partial<ArtifactThread> = {}): ArtifactThread {
  return {
    id: 't-1',
    anchor: { block_id: 'b-1' },
    quote: 'that nobody owns',
    status: 'open',
    asks_agent: true,
    awaiting_agent: false,
    created_by: actor('Tobi'),
    created_at: at,
    resolved_at: null,
    comments: [{ id: 'c-1', author: actor('Tobi'), body: 'Shorter', created_at: at }],
    suggestions: [],
    ...overrides,
  } as unknown as ArtifactThread
}

const type = { howToComment: '', describeChange: () => 'Replace it', applyChange: () => true }

describe('threadViews', () => {
  it('should say the agent is working while it has not answered', () => {
    const [view] = threadViews([thread({ awaiting_agent: true })], { type, agentName: 'Ada', onDecide: vi.fn() })

    expect(view?.working).toBe('Ada is working on it')
  })

  it('should show only pending suggestions, deciding them through the thread', () => {
    const onDecide = vi.fn()
    const suggestions = [
      { id: 's-1', change: { find: 'a' }, status: 'pending', made_by: actor('Ada'), created_at: at, decided_at: null },
      { id: 's-0', change: { find: 'b' }, status: 'rejected', made_by: actor('Ada'), created_at: at, decided_at: at },
    ]
    const [view] = threadViews([thread({ suggestions } as Partial<ArtifactThread>)], {
      type,
      agentName: 'Ada',
      onDecide,
    })

    view?.suggestions[0]?.onAccept()

    expect(view?.suggestions.map((suggestion) => suggestion.id)).toEqual(['s-1'])
    expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 't-1' }), 's-1', { find: 'a' }, true)
  })
})

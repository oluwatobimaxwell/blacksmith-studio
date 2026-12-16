import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { CommentEvent } from '../live'

const latest = vi.hoisted(() => ({ data: null as CommentEvent | null }))

vi.mock('../live', () => ({
  useCommentEvents: () => ({
    lastMessage: latest.data ? { channel: 'project:p1', event: 'comment', data: latest.data, sender: null } : null,
  }),
}))

const { LiveAgentReplying } = await import('../components/live-agent-replying')

const TUNDE = { slug: 'tunde', name: 'Tunde', avatar_url: '', kind: 'agent' as const }
const THREAD = { subject_type: 'task', subject_id: 't1' }

function show(data: CommentEvent | null) {
  latest.data = data
  return render(<LiveAgentReplying projectId="p1" subjectId="t1" />)
}

describe('LiveAgentReplying', () => {
  it('should name the agent while the latest event says it is typing on this thread', () => {
    show({ ...THREAD, action: 'agent_typing_started', agent: TUNDE })

    expect(screen.getByText('Tunde is replying')).toBeInTheDocument()
  })

  it('should show nothing once the agent stops, replies, or types elsewhere', () => {
    for (const data of [
      null,
      { ...THREAD, action: 'agent_typing_stopped', agent: TUNDE, reason: 'no_reply' },
      { ...THREAD, action: 'created', comment_id: 'c2', author_user_id: null, author_agent_slug: 'tunde' },
      { ...THREAD, subject_id: 't2', action: 'agent_typing_started', agent: TUNDE },
    ] satisfies (CommentEvent | null)[]) {
      const { unmount } = show(data)
      expect(screen.queryByText(/is replying/)).not.toBeInTheDocument()
      unmount()
    }
  })
})

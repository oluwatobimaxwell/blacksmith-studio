import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { commentsListQueryKey } from '@blacksmith/api'
import type { CommentEvent } from '../types'

const useWebsocket = vi.hoisted(() => vi.fn())

vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { Project: 'project' },
  EventType: { Comment: 'comment' },
  useWebsocket,
}))

const { useCommentEvents } = await import('../use-comment-events')

const THREAD = { subject_type: 'task', subject_id: 't1' }
const TUNDE = { slug: 'tunde', name: 'Tunde', avatar_url: '', kind: 'agent' as const }

function setup() {
  const queryClient = new QueryClient()
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  renderHook(() => useCommentEvents('p1'), { wrapper })
  const [kind, id, eventType, { onMessage }] = useWebsocket.mock.calls.at(-1)!
  const deliver = (data: CommentEvent) => onMessage({ channel: 'project:p1', event: 'comment', data, sender: null })
  return { kind, id, eventType, deliver, invalidate }
}

describe('useCommentEvents', () => {
  it('should listen for comment events on the project channel', () => {
    const { kind, id, eventType } = setup()

    expect([kind, id, eventType]).toEqual(['project', 'p1', 'comment'])
  })

  it('should refresh the thread a new comment landed on', () => {
    const { deliver, invalidate } = setup()

    deliver({ ...THREAD, action: 'created', comment_id: 'c2', author_user_id: null, author_agent_slug: 'tunde' })

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: commentsListQueryKey({ path: { subject_type: 'task', subject_id: 't1' } }),
    })
  })

  it('should refresh nothing for typing', () => {
    const { deliver, invalidate } = setup()

    deliver({ ...THREAD, action: 'agent_typing_started', agent: TUNDE })
    deliver({ ...THREAD, action: 'agent_typing_stopped', agent: TUNDE, reason: 'no_reply' })

    expect(invalidate).not.toHaveBeenCalled()
  })
})

import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { aiAgentsListQueryKey, aiConversationsListQueryKey, aiTeammatesListQueryKey } from '@blacksmith/api'

const useWebsocket = vi.hoisted(() => vi.fn())

vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { User: 'user' },
  EventType: { Conversation: 'conversation' },
  useWebsocket,
}))

const { useConversationNotices } = await import('../use-conversation-notices')

function setup() {
  const queryClient = new QueryClient()
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  renderHook(() => useConversationNotices(7), { wrapper })
  const [kind, id, eventType, { onMessage }] = useWebsocket.mock.calls.at(-1)!
  const deliver = (action: 'created' | 'updated') =>
    onMessage({
      channel: 'user:7',
      event: 'conversation',
      sender: null,
      data: { action, conversation_id: 'c1', project_id: 'p1' },
    })
  const refreshed = () => invalidate.mock.calls.map(([filters]) => JSON.stringify(filters?.queryKey))
  return { kind, id, eventType, deliver, refreshed }
}

const key = (queryKey: unknown) => JSON.stringify(queryKey)

describe('useConversationNotices', () => {
  it("should listen on the reader's own channel", () => {
    const { kind, id, eventType } = setup()

    expect([kind, id, eventType]).toEqual(['user', 7, 'conversation'])
  })

  it('should move every unread surface on a new message', () => {
    const { deliver, refreshed } = setup()

    deliver('created')

    expect(refreshed()).toEqual(
      expect.arrayContaining([
        key(aiConversationsListQueryKey()),
        key(aiTeammatesListQueryKey({ query: { project_id: 'p1' } })),
        key(aiAgentsListQueryKey()),
      ]),
    )
  })

  it('should move previews but not unread counts on an edit', () => {
    const { deliver, refreshed } = setup()

    deliver('updated')

    expect(refreshed()).toEqual([
      key(aiConversationsListQueryKey()),
      key(aiTeammatesListQueryKey({ query: { project_id: 'p1' } })),
    ])
  })
})

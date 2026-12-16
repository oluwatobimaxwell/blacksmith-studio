import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider, type InfiniteData } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Message, PaginatedMessageList } from '@blacksmith/api'
import { conversationThreadQueryKey } from '../../../queries/ai'

const useWebsocket = vi.hoisted(() => vi.fn())

vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { Conversation: 'conv' },
  EventType: { Conversation: 'conversation' },
  useWebsocket,
}))

const { useConversationEvents } = await import('../use-conversation-events')

describe('useConversationEvents', () => {
  it('should listen on the conversation and put each message into its open thread', () => {
    const queryClient = new QueryClient()
    // The key the open thread reads with, so a live message is seen there.
    const key = conversationThreadQueryKey('c1')
    queryClient.setQueryData<InfiniteData<PaginatedMessageList>>(key, {
      pages: [{ count: 0, total_pages: 1, page: 1, page_size: 20, results: [] }],
      pageParams: [1],
    })
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    renderHook(() => useConversationEvents('c1'), { wrapper })
    const [kind, id, eventType, { onMessage }] = useWebsocket.mock.calls.at(-1)!
    onMessage({
      channel: 'conv:c1',
      event: 'conversation',
      sender: null,
      data: { action: 'created', message: { id: 'm1' } as Message },
    })

    expect([kind, id, eventType]).toEqual(['conv', 'c1', 'conversation'])
    const thread = queryClient.getQueryData<InfiniteData<PaginatedMessageList>>(key)
    expect(thread?.pages[0]?.results.map((m) => m.id)).toEqual(['m1'])
  })
})

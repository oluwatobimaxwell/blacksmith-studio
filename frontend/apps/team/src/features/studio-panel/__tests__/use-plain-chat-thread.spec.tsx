import { describe, expect, it, vi } from 'vitest'
import { renderHook, TestProviders } from '@blacksmith/test-utils'

const useConversationEvents = vi.hoisted(() => vi.fn())
vi.mock('@/api/ws-v2', async (actual) => ({
  ...(await actual<typeof import('@/api/ws-v2')>()),
  useConversationEvents,
}))

const { usePlainChatThread } = await import('../hooks/use-plain-chat-thread')

describe('usePlainChatThread', () => {
  it("should listen for the chat's messages, so a reply stays once it has been written", () => {
    renderHook(() => usePlainChatThread({ projectId: 'p1', chatId: 'c1', currentUserId: 1, pageCardTools: [] }), {
      wrapper: TestProviders,
    })

    expect(useConversationEvents).toHaveBeenLastCalledWith('c1')
  })
})

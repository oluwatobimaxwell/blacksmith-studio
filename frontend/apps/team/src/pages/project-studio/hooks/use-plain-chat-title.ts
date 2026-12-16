import { useConversation } from '@blacksmith/common/queries/ai'

/** What a plain chat is called, once it is read. */
export function usePlainChatTitle(chatId: string): string {
  const { data } = useConversation(chatId)
  return data?.title || 'New chat'
}

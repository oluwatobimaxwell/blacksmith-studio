import { usePlainChat } from '@/api/hooks/project-chats'

/** What a plain chat is called, once it is read. */
export function usePlainChatTitle(chatId: string): string {
  const { data } = usePlainChat(chatId)
  return data?.title || 'New chat'
}

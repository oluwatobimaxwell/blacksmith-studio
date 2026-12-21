import { useUnmadeChat } from './use-unmade-chat'

/** Whether the chat is made on the server: every chat but a project's new one before its first message. */
export function useIsMadeChat(chatId: string): boolean {
  return useUnmadeChat(chatId) === null
}

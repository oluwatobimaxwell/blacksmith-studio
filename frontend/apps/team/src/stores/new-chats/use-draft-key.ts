import { useUnmadeChat } from './use-unmade-chat'

/** Where a chat's message being written is kept: under its id, or for a project's new chat of a kind not made yet,
 *  under one key for that project and kind, the same whatever id the new chat is given, until its first message
 *  makes it. */
export function useDraftKey(chatId: string): string {
  const unmade = useUnmadeChat(chatId)
  return unmade ? `new-${unmade.kind}:${unmade.projectId}` : chatId
}

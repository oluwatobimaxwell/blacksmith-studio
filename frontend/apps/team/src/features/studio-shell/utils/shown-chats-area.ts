import type { ChatsArea } from '@/features/studio-panel'

/** Which chats the sidebar lists for the page shown: a plain chat's, a code chat's, or, on another page, whichever it
 *  listed already (null). */
export function shownChatsArea(route: {
  isInStudio: boolean
  plainChatId: string | null
  isNewPlainChat: boolean
}): ChatsArea | null {
  if (!route.isInStudio) return null
  return route.plainChatId || route.isNewPlainChat ? 'chat' : 'code'
}

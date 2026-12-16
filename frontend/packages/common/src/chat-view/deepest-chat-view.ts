import type { UIMatch } from 'react-router-dom'
import type { ChatView, ChatViewHandle } from './chat-view'

/** The page the deepest matched route that says which page it is, `undefined` when none does. */
export function deepestChatView(matches: readonly UIMatch[]): ChatView | undefined {
  for (const match of [...matches].reverse()) {
    const handle = match.handle as Partial<ChatViewHandle> | undefined
    if (handle?.chatView) return handle.chatView(match.params)
  }
  return undefined
}

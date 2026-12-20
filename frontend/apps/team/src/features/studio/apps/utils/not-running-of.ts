import type { OutsideApp } from '@blacksmith/api'

/** What a dev install's tab says while it is not running: where it runs, the developer's computer or one of their chats,
 *  and, for the chat's own owner, the chat to open. Null while it runs, and for any other app. */
export interface NotRunning {
  name: string
  developer: string
  /** Where `dev` ran last: a computer, or a chat's sandbox that has gone to sleep. */
  ranIn: 'computer' | 'chat' | 'your-chat'
  chat: { projectId: string; sessionId: string } | null
}

export function notRunningOf(outside: OutsideApp | undefined): NotRunning | null {
  const development = outside?.development
  if (!outside || !development || development.is_running) return null
  const chat = development.chat
  return {
    name: outside.name,
    developer: development.developer,
    ranIn: !chat ? 'computer' : chat.is_yours ? 'your-chat' : 'chat',
    chat: chat?.is_yours ? { projectId: chat.project, sessionId: chat.id } : null,
  }
}

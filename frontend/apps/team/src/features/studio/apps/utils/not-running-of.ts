import type { OutsideApp } from '@blacksmith/api'

/** What a dev install's tab says while it is not running: whether it ran on the developer's computer or in a chat, and,
 *  for the chat's own owner only, which chat to open. Null while it runs, and for any other app. */
export interface NotRunning {
  name: string
  developer: string
  ranIn: 'computer' | 'chat'
  chat: { projectId: string; sessionId: string } | null
  /** The workspace's own app it is a dev install of, for its developer: added to a chat, it runs there. */
  sourceApp: string | null
}

export function notRunningOf(outside: OutsideApp | undefined): NotRunning | null {
  const development = outside?.development
  if (!outside || !development || development.is_running) return null
  const chat = development.chat
  return {
    name: outside.name,
    developer: development.developer,
    ranIn: development.in_chat ? 'chat' : 'computer',
    chat: chat ? { projectId: chat.project, sessionId: chat.id } : null,
    sourceApp: development.source_app,
  }
}

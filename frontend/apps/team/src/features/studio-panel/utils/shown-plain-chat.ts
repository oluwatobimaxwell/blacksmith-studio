import type { Conversation } from '@blacksmith/api'
import type { NewChat } from '@/stores'

/** A plain chat as the panel shows it. */
export type ShownPlainChat = Pick<Conversation, 'id' | 'title'>

/** The plain chat the panel shows: the one last open there, the project's new one when that was asked for, else the
 *  latest, or the new one when there is none. */
export function shownPlainChat(
  chats: readonly Conversation[],
  shownId: string,
  draft: NewChat | null,
): ShownPlainChat | null {
  const kept = chats.find((chat) => chat.id === shownId)
  if (kept) return kept
  const fresh = draft ? { id: draft.id, title: '' } : null
  if (fresh && (shownId === fresh.id || chats.length === 0)) return fresh
  return chats[0] ?? fresh
}

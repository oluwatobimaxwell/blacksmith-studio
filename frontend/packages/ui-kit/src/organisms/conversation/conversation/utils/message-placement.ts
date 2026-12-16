import type { ConversationMessage } from '../../types'

/** Where a message sits among its neighbours. */
export interface MessagePlacement {
  /** Same sender as the one before, soon after it: no avatar or name. */
  continues: boolean
  /** The next message continues this one. */
  continued: boolean
  /** The first message of its calendar day. */
  startsDay: boolean
}

/** A pause this long starts a fresh run, so the time shows again. */
const RUN_BREAK_MS = 10 * 60_000

function sameDay(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString()
}

function joins(prev: ConversationMessage | undefined, next: ConversationMessage): boolean {
  if (!prev || prev.senderId !== next.senderId || !sameDay(prev.createdAt, next.createdAt)) return false
  return new Date(next.createdAt).getTime() - new Date(prev.createdAt).getTime() < RUN_BREAK_MS
}

/** Runs of one sender's messages read as one stack; a new day or a long
 *  pause starts a new run. */
export function messagePlacements(messages: ConversationMessage[]): MessagePlacement[] {
  return messages.map((message, i) => {
    const prev = messages[i - 1]
    const next = messages[i + 1]
    return {
      continues: joins(prev, message),
      continued: next !== undefined && joins(message, next),
      startsDay: !prev || !sameDay(prev.createdAt, message.createdAt),
    }
  })
}

import type { PendingMessage } from '@/stores'
import { outgoingOf } from './outgoing-message'
import type { TimelineItem } from './timeline-types'

/** The chat with what the developer just sent on the end, until the server shows it back. */
export function withPending(
  items: readonly TimelineItem[],
  pending: readonly PendingMessage[],
): readonly TimelineItem[] {
  if (pending.length === 0) return items
  return [...items, ...pending.map((each) => ({ type: 'pending' as const, id: each.key, pending: outgoingOf(each) }))]
}

import type { TimelineItem } from './timeline-types'

/** The message the developer is sending, if it is the newest entry: what takes the chat to its end to show it, from
 *  wherever they were reading. Empty otherwise. */
export function sentSignature(items: readonly TimelineItem[]): string {
  const last = items[items.length - 1]
  return last?.type === 'pending' ? last.id : ''
}

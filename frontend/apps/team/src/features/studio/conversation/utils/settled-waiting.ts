import type { TimelineItem } from './timeline-types'

/** The items with no message left waiting once a turn after it has ended: a message its run never read, because that
 *  run stopped first, is not being thought about. The same items back when none changes. */
export function settledWaiting(items: TimelineItem[]): TimelineItem[] {
  let hasEndedAfter = false
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!
    if (item.type === 'turn' && !item.isLive) hasEndedAfter = true
    if (item.type === 'message' && item.isWaiting && hasEndedAfter) items[index] = { ...item, isWaiting: false }
  }
  return items
}

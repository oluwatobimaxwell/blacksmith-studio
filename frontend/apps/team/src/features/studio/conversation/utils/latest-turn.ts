import type { TimelineItem, TurnItem } from './timeline-types'

/** The chat's latest reply, or null before the teammate has replied. */
export function latestTurn(items: readonly TimelineItem[]): TurnItem | null {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!
    if (item.type === 'turn') return item
  }
  return null
}

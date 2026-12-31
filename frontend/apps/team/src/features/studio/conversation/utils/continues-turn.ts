import type { TimelineItem } from './timeline-types'

/** Whether the entry at `index` is a reply that carries on the one before it: the same agent again, with nothing from
 *  anyone between, as a session that stopped and was picked up again is. It is drawn under the first one's name. */
export function continuesTurn(items: readonly TimelineItem[], index: number): boolean {
  const item = items[index]
  const before = items[index - 1]
  return item?.type === 'turn' && before?.type === 'turn' && before.speaker === item.speaker
}

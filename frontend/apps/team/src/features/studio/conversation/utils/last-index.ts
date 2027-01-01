import type { TimelineItem } from './timeline-types'

/** The place of the chat's last item that passes `test`; -1 for none. */
export function lastIndex(items: readonly TimelineItem[], test: (item: TimelineItem) => boolean): number {
  for (let index = items.length - 1; index >= 0; index -= 1) if (test(items[index]!)) return index
  return -1
}

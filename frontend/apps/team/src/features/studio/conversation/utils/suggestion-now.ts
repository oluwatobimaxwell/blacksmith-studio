import type { TimelineItem } from './timeline-types'

/** What the developer might send next: the suggestion that ends the latest reply, while nothing has been said or done
 *  since. Empty when there is none. */
export function suggestionNow(items: readonly TimelineItem[]): string {
  const latest = items[items.length - 1]
  if (latest?.type !== 'turn') return ''
  const last = latest.blocks[latest.blocks.length - 1]
  return last?.type === 'suggestion' ? last.text : ''
}

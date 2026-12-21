import type { TimelineItem } from './timeline-types'

/** The manifest id of the app the latest reply's last step is on, as its card in the chat has it; '' when that step is
 *  on none. */
export function appWorkedOnNow(items: readonly TimelineItem[]): string {
  const latest = items[items.length - 1]
  if (latest?.type !== 'turn') return ''
  const last = latest.blocks[latest.blocks.length - 1]
  return last?.type === 'app' ? last.key : ''
}

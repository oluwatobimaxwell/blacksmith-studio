import type { TimelineItem } from './timeline-types'

/** Whether the teammate is planning now: as its latest reply, still under way, last said. */
export function planningNow(items: readonly TimelineItem[]): boolean {
  const reply = items.filter((item) => item.type === 'turn').pop()
  if (reply?.type !== 'turn' || !reply.isLive) return false
  const planning = reply.blocks.filter((block) => block.type === 'planning').pop()
  return planning?.type === 'planning' && planning.isOn
}

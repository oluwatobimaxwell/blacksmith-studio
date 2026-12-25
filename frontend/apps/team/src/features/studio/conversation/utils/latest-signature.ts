import type { TimelineItem } from './timeline-types'

/**
 * What changes at the bottom of the conversation, cheaply: the newest entry,
 * and how far its newest block has grown. Enough to follow new work down
 * without reading the conversation to find out; earlier messages loaded above
 * leave it as it was, so the reader keeps their place.
 */
export function latestSignature(items: readonly TimelineItem[]): string {
  const last = items[items.length - 1]
  if (!last) return '0'
  if (last.type === 'flow-move') return `${last.id}:${last.move.runs.map((run) => run.status).join()}`
  if (last.type !== 'turn') return last.id
  const block = last.blocks[last.blocks.length - 1]
  const size = !block ? 0 : block.type === 'prose' ? block.text.length : block.type === 'work' ? block.steps.length : 1
  return `${last.id}:${last.blocks.length}:${size}`
}

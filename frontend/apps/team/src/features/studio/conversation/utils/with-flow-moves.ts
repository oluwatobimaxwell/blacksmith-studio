import type { FlowTicketMove } from '@blacksmith/api'
import type { TimelineItem } from './timeline-types'

/** When an entry happened, for placing a move among them; one still being sent is last. */
function timeOf(item: TimelineItem): number {
  switch (item.type) {
    case 'turn':
    case 'sub-agent':
      return Date.parse(item.at)
    case 'message':
      return Date.parse(item.message.sentAt)
    case 'flow-move':
      return Date.parse(item.move.at)
    case 'pending':
      return Number.POSITIVE_INFINITY
  }
}

/** The chat with its tickets' Flow moves placed where they happened: each before the first entry that came after it,
 *  so the chat reads as the ticket's life. */
export function withFlowMoves(
  items: readonly TimelineItem[],
  moves: readonly FlowTicketMove[],
): readonly TimelineItem[] {
  if (moves.length === 0) return items
  const placed: TimelineItem[] = moves.map((move) => ({ type: 'flow-move', id: `flow-move-${move.id}`, move }))
  const merged = [...items]
  for (const entry of placed) {
    const at = merged.findIndex((item) => timeOf(item) > timeOf(entry))
    merged.splice(at < 0 ? merged.length : at, 0, entry)
  }
  return merged
}

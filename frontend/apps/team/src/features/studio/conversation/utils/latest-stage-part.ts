import { lastIndex } from './last-index'
import { teammatePart } from './teammate-part'
import type { SubAgentItem, TimelineItem } from './timeline-types'

/** The chat's latest stage part: a stage agent's, folded from what Flow asked it, or Build's teammate at work, whichever
 *  the chat shows last. `folded`: a stage agent's part, whose answers to the person follow it outside. */
export function latestPart(items: readonly TimelineItem[]): { at: number; item: SubAgentItem; folded: boolean } | null {
  const at = lastIndex(items, (item) => item.type === 'sub-agent')
  const teammate = teammatePart(items)
  if (teammate && teammate.at > at) return { ...teammate, folded: false }
  return at < 0 ? null : { at, item: items[at] as SubAgentItem, folded: true }
}

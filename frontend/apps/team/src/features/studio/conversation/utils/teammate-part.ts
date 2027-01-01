import { TaskStatusEnum } from '@blacksmith/api'
import { lastIndex } from './last-index'
import type { SubAgentItem, TimelineItem, TurnItem } from './timeline-types'

/** The part Build's teammate plays in its turns, as the server names it. */
export const TEAMMATE_PART = 'teammate'

/** Build's teammate as a stage part, from where the chat shows the ticket entering Build: its turns there as one part,
 *  for the box over the composer. Its turns stay in the chat as the chat's own, since the teammate is the chat's own
 *  agent and Flow sends it no brief of its own. `at`: the move's place in the items; null with no teammate turn yet. */
export function teammatePart(items: readonly TimelineItem[]): { item: SubAgentItem; at: number } | null {
  const at = lastIndex(items, (item) => item.type === 'flow-move' && item.move.to_status === TaskStatusEnum.BUILD)
  if (at < 0) return null
  const turns = items
    .slice(at + 1)
    .filter((item): item is TurnItem => item.type === 'turn' && item.stagePart === TEAMMATE_PART)
  const first = turns[0]
  if (!first) return null
  const { move } = items[at] as Extract<TimelineItem, { type: 'flow-move' }>
  return {
    at,
    item: {
      type: 'sub-agent',
      id: `teammate:${move.id}`,
      flow: { stage: TaskStatusEnum.BUILD, agent: '', role: TEAMMATE_PART, asked: 'Build the ticket.' },
      brief: '',
      at: first.at,
      runId: first.sourceId,
      turns,
    },
  }
}

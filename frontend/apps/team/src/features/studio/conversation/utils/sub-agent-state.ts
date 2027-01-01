import { flowStageLabel } from './flow-stage-label'
import { isTurnAtWork } from './is-turn-at-work'
import type { SubAgentItem } from './timeline-types'

export type SubAgentStatus = 'starting' | 'working' | 'done' | 'stopped'

/** How a stage agent's part stands: no turn yet, one under way, or its last turn settled, well or cut short. */
export function subAgentStatus(item: SubAgentItem): SubAgentStatus {
  const last = item.turns[item.turns.length - 1]
  if (!last) return 'starting'
  if (isTurnAtWork(last)) return 'working'
  return last.blocks.some((block) => block.type === 'outcome') ? 'stopped' : 'done'
}

/** What the stage agent last said, for the card: its latest words, or '' before it has said any. */
export function subAgentLastWords(item: SubAgentItem): string {
  for (let turn = item.turns.length - 1; turn >= 0; turn -= 1) {
    const blocks = item.turns[turn]!.blocks
    for (let index = blocks.length - 1; index >= 0; index -= 1) {
      const block = blocks[index]!
      if (block.type === 'prose' && block.text.trim()) return block.text.trim()
    }
  }
  return ''
}

/** A stage agent's card title: who it is and at which stage, "Tester · Test". */
export function subAgentTitle(item: SubAgentItem): string {
  return [subAgentName(item), flowStageLabel(item.flow.stage)].filter(Boolean).join(' · ')
}

/** The stage agent's name on its card and transcript: its role, "Tester". */
export function subAgentName(item: SubAgentItem): string {
  const role = item.flow.role || 'agent'
  return role.charAt(0).toUpperCase() + role.slice(1)
}

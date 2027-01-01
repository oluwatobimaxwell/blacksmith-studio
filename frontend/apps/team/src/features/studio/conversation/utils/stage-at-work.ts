import { FlowActionRunStatusEnum, type FlowTicketMove } from '@blacksmith/api'
import type { TodoTask } from '@blacksmith/common'
import { toolSummary } from '../../side-panel/utils/tool-summary'
import { stepSaid } from './fold-label'
import { subAgentLastWords, subAgentStatus } from './sub-agent-state'
import type { SubAgentItem, TimelineItem, ToolStep, TurnItem } from './timeline-types'
import { todoOverComposer } from './working-todo'

/** A Flow stage's agent at work in the chat, or waiting on the person with its stage still open. */
export interface StageAtWork {
  /** Its part, with its answers to the person since folded in. */
  item: SubAgentItem
  /** The ticket it works, "BACKLOG-010"; '' when the chat has not shown its move. */
  taskCode: string
  /** Working: a turn of its is under way. Waiting: it has stopped for the person, its stage still open. */
  state: 'working' | 'waiting'
  /** What it has done so far, "Read 18 files, ran 65 commands"; '' before its first step. */
  summary: string
  /** What it is on now, its latest step, or once it waits, what it last said. */
  now: string
  /** Its task list while some of it is left. */
  todo: TodoTask[] | null
}

/** The stage agent to keep over the composer: the chat's latest stage part, while its turn works or its stage is still
 *  open and waits on the person. Nothing once the ticket moved on, or with no stage part in the chat. */
export function stageAtWork(items: readonly TimelineItem[]): StageAtWork | null {
  const at = lastIndex(items, (item) => item.type === 'sub-agent')
  if (at < 0) return null
  const found = items[at] as SubAgentItem
  const { stage, role } = found.flow
  const after = items.slice(at + 1)
  if (after.some((item) => item.type === 'flow-move' && item.move.to_status !== stage)) return null
  // Its answers to the person come after their messages, outside its part: the turns that play the same part.
  const answers = after.filter((item): item is TurnItem => item.type === 'turn' && item.stagePart === role)
  const item = answers.length ? { ...found, turns: [...found.turns, ...answers] } : found
  const move = latestMoveTo(items, stage)
  const status = subAgentStatus(item)
  const isOpen = move?.runs.some((run) => run.status === FlowActionRunStatusEnum.RUNNING) ?? false
  const state = status === 'working' || status === 'starting' ? 'working' : isOpen ? 'waiting' : null
  if (!state) return null
  const steps = item.turns.flatMap((turn) => turn.blocks.flatMap((block) => (block.type === 'work' ? block.steps : [])))
  return {
    item,
    taskCode: move?.task_code ?? '',
    state,
    summary: toolSummary(steps),
    now: state === 'working' ? latestLine(steps) || found.flow.asked : subAgentLastWords(item),
    todo: todoOverComposer(item.turns),
  }
}

function lastIndex(items: readonly TimelineItem[], test: (item: TimelineItem) => boolean): number {
  for (let index = items.length - 1; index >= 0; index -= 1) if (test(items[index]!)) return index
  return -1
}

function latestMoveTo(items: readonly TimelineItem[], stage: string): FlowTicketMove | null {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!
    if (item.type === 'flow-move' && item.move.to_status === stage) return item.move
  }
  return null
}

function latestLine(steps: readonly ToolStep[]): string {
  const last = steps[steps.length - 1]
  return last ? stepSaid(last) : ''
}

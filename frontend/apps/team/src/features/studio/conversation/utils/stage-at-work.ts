import { FlowActionRunStatusEnum, type FlowTicketMove } from '@blacksmith/api'
import type { TodoTask } from '@blacksmith/common'
import { toolSummary } from '../../side-panel/utils/tool-summary'
import { stepSaid } from './fold-label'
import { lastIndex } from './last-index'
import { latestPart } from './latest-stage-part'
import { subAgentLastWords, subAgentStatus, type SubAgentStatus } from './sub-agent-state'
import type { SubAgentItem, TimelineItem, ToolStep, TurnItem } from './timeline-types'
import { todoOverComposer } from './working-todo'

/** A Flow stage's agent at work in the chat, or waiting on the person with its stage still open. */
export interface StageAtWork {
  /** Its part, with its answers to the person since folded in. */
  item: SubAgentItem
  /** The move that asked it, its own id; '' when the chat has not shown it. */
  moveId: string
  /** The ticket it works, its id and its code, "BACKLOG-010"; '' when the chat has not shown its move. */
  taskId: string
  taskCode: string
  /** Working: a turn of its is under way. Waiting: it has stopped for the person, its stage still open. Stopped: its
   *  part failed before it finished, and may be picked up where it stopped. */
  state: 'working' | 'waiting' | 'stopped'
  /** What it has done so far, "Read 18 files, ran 65 commands"; '' before its first step. */
  summary: string
  /** What it is on now, its latest step; once it waits, what it last said; once it stopped, why. */
  now: string
  /** Its task list while some of it is left. */
  todo: TodoTask[] | null
  /** Its latest turn, folded into its part, was asked for and has not started: the chat's waiting card has no line of
   *  its own to sit on. */
  isQueued: boolean
}

/** The stage agent to keep over the composer: the chat's latest stage part, while its turn works or its stage is still
 *  open and waits on the person. Nothing once the ticket moved on, or with no stage part in the chat. */
export function stageAtWork(items: readonly TimelineItem[]): StageAtWork | null {
  const part = latestPart(items)
  if (!part) return null
  const { at, item: found, folded } = part
  const { stage, role } = found.flow
  const after = items.slice(at + 1)
  if (after.some((item) => item.type === 'flow-move' && item.move.to_status !== stage)) return null
  // Its answers to the person come after their messages, outside its part: the turns that play the same part. Build's
  // teammate part is its turns already.
  const answers = folded
    ? after.filter((item): item is TurnItem => item.type === 'turn' && item.stagePart === role)
    : []
  const item = answers.length ? { ...found, turns: [...found.turns, ...answers] } : found
  const move = latestMoveTo(items, stage)
  const status = subAgentStatus(item)
  // The stage's latest agent part, to tell it at work or waiting: a part picked up again joins the same move, after the
  // one that stopped, and has no chat until it starts.
  const runs = [...(move?.runs ?? [])].reverse()
  const action = runs.find((run) => run.chat_id)?.action
  const latest = action ? runs.find((run) => run.action === action) : undefined
  const state = stateOf(status, latest?.status, move?.stopped ?? '')
  if (!state) return null
  const steps = item.turns.flatMap((turn) => turn.blocks.flatMap((block) => (block.type === 'work' ? block.steps : [])))
  return {
    item,
    moveId: move?.id ?? '',
    taskId: move?.task_id ?? '',
    taskCode: move?.task_code ?? '',
    state,
    summary: toolSummary(steps),
    now: {
      working: () => latestLine(steps) || found.flow.asked,
      waiting: () => subAgentLastWords(item),
      stopped: () => move?.stopped ?? '',
    }[state](),
    todo: todoOverComposer(item.turns),
    isQueued: folded && item.turns[item.turns.length - 1]?.status === 'queued',
  }
}

/** `stopped`: why the stage's agent stopped, as the server tells it, while its part may be picked up again. */
function stateOf(status: SubAgentStatus, part: string | undefined, stopped: string): StageAtWork['state'] | null {
  if (status === 'working' || status === 'starting' || part === FlowActionRunStatusEnum.QUEUED) return 'working'
  if (part === FlowActionRunStatusEnum.RUNNING) return 'waiting'
  return stopped ? 'stopped' : null
}

function latestMoveTo(items: readonly TimelineItem[], stage: string): FlowTicketMove | null {
  const at = lastIndex(items, (item) => item.type === 'flow-move' && item.move.to_status === stage)
  return at < 0 ? null : (items[at] as Extract<TimelineItem, { type: 'flow-move' }>).move
}

function latestLine(steps: readonly ToolStep[]): string {
  const last = steps[steps.length - 1]
  return last ? stepSaid(last) : ''
}

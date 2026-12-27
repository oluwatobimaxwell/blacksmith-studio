import type { PanelSelection } from './panel-selection'
import { survivingWork } from './surviving-work'
import { hasOutput, isFileChange } from './tool-summary'
import type { TimelineItem, ToolStep, TurnItem, WorkBlock } from '../../conversation/utils/timeline-types'
import { workOf } from '../../conversation/utils/work-of'

/** A command, opened from its work: still running while it is that work's newest step and the work is live. */
export function commandSelection(step: ToolStep, work: Extract<PanelSelection, { type: 'work' }>): PanelSelection {
  const isRunning = Boolean(work.isLive) && work.steps[work.steps.length - 1]?.id === step.id
  return {
    type: 'command',
    id: step.id,
    step,
    isRunning,
    isRunLive: work.isRunLive ?? Boolean(work.isLive),
    back: work,
  }
}

/** A selection as the URL keeps it: its kind and its id, nothing that goes stale. */
export const selectionRef = (selection: PanelSelection) => `${selection.type}:${selection.id}`

type WorkSelection = Extract<PanelSelection, { type: 'work' }>

/** Work as the panel opens it. Only the latest part of a live run, and its last block, is live. */
function workSelection(turn: TurnItem, index: number, block: WorkBlock): WorkSelection {
  const isRunLive = turn.isLive
  return {
    type: 'work',
    id: block.id,
    steps: block.steps,
    isLive: isRunLive && turn.isLatest && index === turn.blocks.length - 1,
    isRunLive,
    startedAt: turn.at,
  }
}

/**
 * What one tool call opens in the panel: a changed file, a command and what
 * it wrote, or, for anything else, the stretch of work it was part of. The
 * file and the command go back to that work.
 */
export function toolSelection(turn: TurnItem, block: WorkBlock, step: ToolStep): PanelSelection {
  const work = workSelection(
    turn,
    turn.blocks.findIndex((each) => workOf(each) === block),
    block,
  )
  if (isFileChange(step)) return { type: 'edit', id: step.id, step, isRunLive: work.isRunLive, back: work }
  if (hasOutput(step)) return commandSelection(step, work)
  return work
}

/**
 * What a `selectionRef` points at, read from the conversation as it is now:
 * work still going keeps growing after it is opened, and stops. Work whose
 * first steps have since been dropped is found by what is left of it. Null
 * once it is gone from the conversation.
 */
export function selectionFor(ref: string | null, items: readonly TimelineItem[]): PanelSelection | null {
  if (!ref) return null
  const at = ref.indexOf(':')
  const type = ref.slice(0, at)
  const id = ref.slice(at + 1)

  if (type === 'sub-agent') {
    const item = items.find((each) => each.type === 'sub-agent' && each.id === id)
    return item?.type === 'sub-agent' ? { type, id, item } : null
  }
  // A stage agent's turns are in its card, and their steps open from its transcript.
  const turns = items.flatMap((item): TurnItem[] =>
    item.type === 'turn' ? [item] : item.type === 'sub-agent' ? item.turns : [],
  )
  for (const turn of turns) {
    for (const [index, each] of turn.blocks.entries()) {
      const block = workOf(each)
      if (block) {
        const work = workSelection(turn, index, block)
        if (type === 'work' && block.id === id) return work
        const step = type === 'edit' || type === 'command' ? block.steps.find((each) => each.id === id) : undefined
        if (step && type === 'edit') return { type: 'edit', id, step, isRunLive: work.isRunLive, back: work }
        if (step) return commandSelection(step, work)
      }
    }
  }
  const survivor = type === 'work' ? survivingWork(id, turns) : null
  return survivor ? workSelection(survivor.turn, survivor.index, survivor.block) : null
}

import type { TaskRun } from '@blacksmith/api'
import { sameOutgoing } from './outgoing-message'
import type { TimelineItem, TurnBlock } from './timeline-types'

/**
 * `next` with every entry that reads the same as it did in `prev` swapped for
 * the one already drawn. A rebuild after one new step makes every entry anew;
 * kept, the entries that did not change keep their identity, and the
 * conversation redraws only the turn that grew. Answers `prev` itself when
 * nothing changed at all.
 */
export function keepUnchanged(
  prev: readonly TimelineItem[] | null,
  next: readonly TimelineItem[],
): readonly TimelineItem[] {
  if (!prev) return next
  const before = new Map(prev.map((item) => [item.id, item]))
  let changed = prev.length !== next.length
  const kept = next.map((item, index) => {
    const old = before.get(item.id)
    const same = old !== undefined && sameItem(old, item)
    if (!same || prev[index] !== old) changed = true
    return same ? old : item
  })
  return changed ? kept : prev
}

function sameItem(a: TimelineItem, b: TimelineItem): boolean {
  if (a === b) return true
  switch (a.type) {
    case 'turn':
      return (
        b.type === 'turn' &&
        a.isLatest === b.isLatest &&
        a.at === b.at &&
        a.sourceId === b.sourceId &&
        a.speaker === b.speaker &&
        a.status === b.status &&
        a.isLive === b.isLive &&
        a.blocks.length === b.blocks.length &&
        a.blocks.every((block, index) => sameBlock(block, b.blocks[index]!))
      )
    case 'message':
      return (
        b.type === 'message' &&
        a.isWaiting === b.isWaiting &&
        (a.message === b.message || JSON.stringify(a.message) === JSON.stringify(b.message))
      )
    case 'pending':
      return b.type === 'pending' && sameOutgoing(a.pending, b.pending)
    case 'flow-move':
      return b.type === 'flow-move' && JSON.stringify(a.move) === JSON.stringify(b.move)
    case 'sub-agent':
      return (
        b.type === 'sub-agent' &&
        a.runId === b.runId &&
        a.turns.length === b.turns.length &&
        a.turns.every((turn, index) => sameItem(turn, b.turns[index]!))
      )
  }
}

function sameBlock(a: TurnBlock, b: TurnBlock): boolean {
  if (a.type !== b.type || a.id !== b.id) return false
  if (a.type === 'prose' && b.type === 'prose') return a.text === b.text && a.isTyping === b.isTyping
  if (a.type === 'work' && b.type === 'work') {
    const lastA = a.steps[a.steps.length - 1]
    const lastB = b.steps[b.steps.length - 1]
    return a.steps.length === b.steps.length && lastA?.id === lastB?.id && lastA?.line === lastB?.line
  }
  if (a.type === 'card' && b.type === 'card') {
    return (
      a.call === b.call &&
      JSON.stringify(a.message.toolCards?.[a.call.id]) === JSON.stringify(b.message.toolCards?.[b.call.id])
    )
  }
  if (a.type === 'app' && b.type === 'app')
    return a.name === b.name && a.calls.length === b.calls.length && sameBlock(a.work, b.work)
  if (a.type === 'artifact' && b.type === 'artifact')
    return a.ref === b.ref && a.answer === b.answer && a.step.title === b.step.title
  // A Flow card reads its answer and the ticket itself: the block is the same while its call is.
  if (a.type === 'flow' && b.type === 'flow') return a.ref === b.ref
  // A testing card reads its answer and the checklist itself, likewise.
  if (a.type === 'testing' && b.type === 'testing') return a.ref === b.ref
  // The GitHub card reads the connection itself: the block is the same while it is there.
  if (a.type === 'github') return true
  // A proposal's card reads the proposal itself: the block is the same while its id is.
  if (a.type === 'proposal') return true
  if (a.type === 'interrupted') return true
  if (a.type === 'planning' && b.type === 'planning') return a.isOn === b.isOn
  if (a.type === 'suggestion' && b.type === 'suggestion') return a.text === b.text
  if (a.type === 'todo' && b.type === 'todo') return a.list === b.list && sameData(a.tasks, b.tasks)
  if (a.type === 'skill' && b.type === 'skill') return a.name === b.name && a.drawsCases === b.drawsCases
  // Read afresh from the step at each rebuild: the same while what they hold reads the same.
  if (a.type === 'question' && b.type === 'question') return a.ref === b.ref && sameData(a.question, b.question)
  if (a.type === 'plan' && b.type === 'plan') return a.ref === b.ref && sameData(a.plan, b.plan)
  if (a.type === 'answer' && b.type === 'answer') return sameData(a.answer, b.answer)
  if (a.type === 'server-command' && b.type === 'server-command') return sameData(a.ask, b.ask)
  if (a.type === 'preview' && b.type === 'preview')
    return a.runId === b.runId && a.ref === b.ref && a.at === b.at && sameData(a.step, b.step)
  if (a.type === 'outcome' && b.type === 'outcome') return a.isCarriedOn === b.isCarriedOn && sameRun(a.run, b.run)
  if ('run' in a && 'run' in b) return sameRun(a.run, b.run)
  return false
}

/** Whether two small payloads a block was read from hold the same. */
const sameData = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

/** Everything a run's cards read, bar the step trail, which the blocks compare. */
function sameRun(a: TaskRun, b: TaskRun): boolean {
  if (a === b) return true
  return JSON.stringify({ ...a, steps: null }) === JSON.stringify({ ...b, steps: null })
}

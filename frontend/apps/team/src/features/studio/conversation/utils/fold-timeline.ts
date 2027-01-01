import type { TaskRun } from '@blacksmith/api'
import { isMessageWaiting } from './is-message-waiting'
import type { TimelineAtom } from './timeline-atoms'
import type { TimelineItem, TurnBlock, TurnItem } from './timeline-types'
import { newTurn } from './new-turn'
import { settledWaiting } from './settled-waiting'
import { carriedOnRuns } from './carried-on-runs'
import { sentMessageOf } from './sent-message'
import { withProposal, withStep } from './turn-blocks'

/**
 * The atoms as a chat. Every run is a turn of the teammate's, its steps run
 * together until the developer says something, and it ends on what it came to.
 */
export function foldTimeline(atoms: readonly TimelineAtom[]): TimelineItem[] {
  const items: TimelineItem[] = []
  // Where the turn still being added to sits in `items`, or -1 when something was said since.
  let open = -1
  const carriedOn = carriedOnRuns(atoms)

  const turnFor = (run: TaskRun, at: string | null | undefined): TurnItem => {
    const current = items[open]
    if (current?.type === 'turn' && current.sourceId === run.id) return current
    const turn = newTurn(run, items.length, at)
    items.push(turn)
    open = items.length - 1
    return turn
  }

  for (const atom of atoms) {
    if (atom.type === 'message') {
      open = -1
      items.push({
        type: 'message',
        id: `message:${atom.message.id}`,
        message: sentMessageOf(atom.message),
        isWaiting: isMessageWaiting(atom.message),
      })
      continue
    }
    if (atom.type === 'start') {
      open = -1
      // Every run opens a turn whether or not it kept any steps.
      turnFor(atom.run, atom.run.started_at)
      continue
    }
    if (atom.type === 'proposal') {
      const turn = turnFor(atom.run, atom.proposal.created_at)
      items[open] = { ...turn, blocks: withProposal(turn.blocks, atom.proposal.id) }
      continue
    }
    const turn = turnFor(atom.run, atom.type === 'step' ? atom.step.at : null)
    const blocks =
      atom.type === 'step'
        ? withStep(turn.blocks, atom.run.id, atom.step)
        : withEnding(turn.blocks, atom.run, carriedOn.has(atom.run.id))
    items[open] = { ...turn, blocks }
  }
  return settledWaiting(markLatest(items))
}

/** Every part of a run but its last is where it was, not where it is. A part
 *  already marked is left as it is, so it keeps its identity. */
export function markLatest(items: TimelineItem[]): TimelineItem[] {
  const seen = new Set<string>()
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!
    if (item.type !== 'turn') continue
    if (seen.has(item.sourceId) && item.isLatest) items[index] = { ...item, isLatest: false }
    seen.add(item.sourceId)
  }
  return items
}

/** The blocks with what the run came to on the end: the pull request it opened,
 *  the test cases written, or how it stopped short. A turn that ended well needs no card: its reply says so. */
function withEnding(blocks: readonly TurnBlock[], run: TaskRun, isCarriedOn: boolean): TurnBlock[] {
  if (run.kind === 'pull_request' && run.state === 'succeeded') {
    return [...blocks, { type: 'pull-request', id: `pr:${run.id}`, run }]
  }
  if (run.kind === 'qa' && run.state === 'succeeded') {
    return [...blocks, { type: 'qa-checklist', id: `qa:${run.id}`, run }]
  }
  if (run.state === 'succeeded' || run.state === 'no_change') return [...blocks]
  return [...blocks, { type: 'outcome', id: `outcome:${run.id}`, run, isCarriedOn }]
}

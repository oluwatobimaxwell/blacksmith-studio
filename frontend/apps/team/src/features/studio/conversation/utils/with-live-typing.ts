import { LIVE_RUN_STATES } from './live-run-states'
import type { TaskRun } from '@blacksmith/api'
import { markLatest } from './fold-timeline'
import { newTurn } from './new-turn'
import type { TimelineItem } from './timeline-types'
import { withTyping } from './turn-blocks'

/**
 * The conversation with what each live run's agent is writing right now on
 * the end. Typing is always the newest thing said, so it only ever touches
 * the last entries: the rest of the conversation is left as it is, and
 * keeps its identity, however fast the words come.
 */
export function withLiveTyping(
  items: readonly TimelineItem[],
  runs: readonly TaskRun[],
  typing: Readonly<Record<string, string>>,
): readonly TimelineItem[] {
  const writing = runs.filter((run) => LIVE_RUN_STATES.includes(run.state) && typing[run.id])
  if (writing.length === 0) return items
  const out = [...items]
  for (const run of writing) {
    const last = out[out.length - 1]
    const turn = last?.type === 'turn' && last.sourceId === run.id ? last : newTurn(run, out.length)
    const typed = { ...turn, blocks: withTyping(turn.blocks, run.id, typing[run.id]!) }
    if (turn === last) out[out.length - 1] = typed
    else out.push(typed)
  }
  return markLatest(out)
}

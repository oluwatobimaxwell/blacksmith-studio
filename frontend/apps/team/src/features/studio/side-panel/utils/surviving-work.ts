import type { TurnBlock, TurnItem } from '../../conversation/utils/timeline-types'

type WorkBlock = Extract<TurnBlock, { type: 'work' }>

/** A step's or a block's place in its run, read off an id like `run:12`; null for anything else. */
function seqOf(id: string, runId: string): number | null {
  if (!id.startsWith(`${runId}:`)) return null
  const seq = Number(id.slice(runId.length + 1))
  return Number.isInteger(seq) ? seq : null
}

/**
 * The work an opened id now goes by, once the run's oldest steps have been
 * dropped (only its latest few are kept) and taken the step the work was named
 * after with them. What is left of it is the run's first work, as long as
 * nothing the agent said comes before it: that would mean the work ended
 * before the cut and is gone whole.
 */
export function survivingWork(
  id: string,
  turns: readonly TurnItem[],
): { turn: TurnItem; index: number; block: WorkBlock } | null {
  const runId = id.slice(0, id.lastIndexOf(':'))
  const opened = seqOf(id, runId)
  if (opened === null) return null
  for (const turn of turns) {
    if (turn.sourceId !== runId) continue
    for (const [index, block] of turn.blocks.entries()) {
      if (block.type !== 'work' && block.type !== 'prose') continue
      const first = seqOf(block.id, runId)
      if (first === null) continue
      return block.type === 'work' && first > opened ? { turn, index, block } : null
    }
  }
  return null
}

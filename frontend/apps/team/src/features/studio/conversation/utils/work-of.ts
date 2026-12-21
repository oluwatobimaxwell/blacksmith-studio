import type { TurnBlock, WorkBlock } from './timeline-types'

/** The tool calls a block draws as lines: a stretch of work, or the steps on an app's card; none for anything else. */
export function workOf(block: TurnBlock): WorkBlock | null {
  if (block.type === 'work') return block
  return block.type === 'app' ? block.work : null
}

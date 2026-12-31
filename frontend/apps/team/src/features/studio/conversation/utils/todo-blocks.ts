import type { TurnBlock } from './timeline-types'
import { withReplacedBlock } from './with-replaced-block'

type TodoBlock = Extract<TurnBlock, { type: 'todo' }>

/** The blocks with the turn's task list as it now stands: a change to a list updates it where it was first written,
 *  rather than adding another, so the turn shows each list once, ticking along. A new list, started once every task
 *  of the last was done, is a block of its own. */
export function withTodoStep(blocks: readonly TurnBlock[], block: TodoBlock): TurnBlock[] {
  return withReplacedBlock(blocks, block, (each) => each.type === 'todo' && each.list === block.list)
}

import type { TodoTask } from '@blacksmith/common'
import { isTurnAtWork } from './is-turn-at-work'
import type { TimelineItem, TurnItem } from './timeline-types'
import { isTodoOverComposer } from './todo-progress'

/** The task list kept over the composer: the latest list of the chat's latest turn, while some of it is left. A Flow
 *  stage's agent's turn keeps its own in the stage's box. */
export function workingTodo(items: readonly TimelineItem[]): TodoTask[] | null {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!
    if (item.type === 'turn') return item.stagePart ? null : todoOverComposer([item])
  }
  return null
}

/** The latest task list in these turns, while some of it is left or the last of them is at work. */
export function todoOverComposer(turns: readonly TurnItem[]): TodoTask[] | null {
  const last = turns[turns.length - 1]
  const lists = turns.flatMap((turn) => turn.blocks.filter((block) => block.type === 'todo'))
  const list = lists[lists.length - 1]
  return last && list?.type === 'todo' && isTodoOverComposer(list.tasks, isTurnAtWork(last)) ? list.tasks : null
}

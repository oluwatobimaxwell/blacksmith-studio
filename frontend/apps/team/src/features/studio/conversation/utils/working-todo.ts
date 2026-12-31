import type { TodoTask } from '@blacksmith/common'
import { isTurnAtWork } from './is-turn-at-work'
import { latestTurn } from './latest-turn'
import type { TimelineItem } from './timeline-types'
import { isTodoOverComposer } from './todo-progress'

/** The task list kept over the composer: the latest list of the turn at work, while some of it is left. */
export function workingTodo(items: readonly TimelineItem[]): TodoTask[] | null {
  const turn = latestTurn(items)
  if (!turn) return null
  const list = turn.blocks.filter((block) => block.type === 'todo').pop()
  return list?.type === 'todo' && isTodoOverComposer(list.tasks, isTurnAtWork(turn)) ? list.tasks : null
}

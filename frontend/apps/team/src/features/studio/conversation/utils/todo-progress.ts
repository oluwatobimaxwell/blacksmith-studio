import type { TodoTask } from '@blacksmith/common'

/** How the agent's task list stands: how many are done of how many, and the one under way, if any. */
export interface TodoProgress {
  done: number
  total: number
  current: TodoTask | null
  isAllDone: boolean
}

export function todoProgress(tasks: readonly TodoTask[]): TodoProgress {
  const done = tasks.filter((task) => task.status === 'completed').length
  return {
    done,
    total: tasks.length,
    current: tasks.find((task) => task.status === 'in_progress') ?? null,
    isAllDone: tasks.length > 0 && done === tasks.length,
  }
}

/** Whether a list is kept over the composer rather than in its turn: while its turn is at work and some is left. */
export function isTodoOverComposer(tasks: readonly TodoTask[], isTurnAtWork: boolean): boolean {
  return isTurnAtWork && tasks.length > 0 && !todoProgress(tasks).isAllDone
}

/** The list's line: what is under way while the turn works, then how it ended. */
export function todoTitle(progress: TodoProgress, isLive: boolean): string {
  const { done, total, current } = progress
  if (isLive && current) return current.activeForm || current.subject
  if (progress.isAllDone) return total === 1 ? 'Finished its task' : `Finished all ${total} tasks`
  return `${done} of ${total} tasks done`
}

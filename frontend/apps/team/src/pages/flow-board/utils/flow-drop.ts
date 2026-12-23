import type { Task, TaskStatusEnum } from '@blacksmith/api'

/** What dropping a card on another column does. `pull`: from Design into Build, handed to a new chat that starts it.
 *  `done`: finished through the completion flow. `merge`: its pull request is still open, and merging it is what
 *  finishes it. `move`: an ordinary move, back to Build included, which the server checks. */
export type FlowDrop = 'pull' | 'done' | 'merge' | 'move'

export function flowDrop(task: Task, to: TaskStatusEnum): FlowDrop | null {
  if (to === task.status) return null
  if (to === 'build' && task.status === 'design') return 'pull'
  if (to !== 'done') return 'move'
  return task.pull_request_status === 'open' ? 'merge' : 'done'
}

import type { Task, TaskStatusEnum } from '@blacksmith/api'

/** What dropping a card on another column does. `pull`: from Specs into Build, handed to a new chat that starts it.
 *  `approve`: into Done, approved as in Deploy (`useFlowApprove`). `move`: an ordinary move, back to Build included,
 *  which the server checks. */
export type FlowDrop = 'pull' | 'approve' | 'move'

export function flowDrop(task: Task, to: TaskStatusEnum): FlowDrop | null {
  if (to === task.status) return null
  if (to === 'build' && task.status === 'specs') return 'pull'
  return to === 'done' ? 'approve' : 'move'
}

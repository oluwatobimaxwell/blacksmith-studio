import type { Task } from '@blacksmith/api'

/** Approving a Deploy ticket: merging its open pull request, or closing it with a note when it has none. */
export const approveLabel = (task: Task): string =>
  task.pull_request_status === 'open' ? 'Approve and merge' : 'Approve'

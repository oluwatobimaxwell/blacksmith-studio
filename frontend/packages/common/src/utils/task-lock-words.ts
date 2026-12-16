import type { Task } from '@blacksmith/api'
import { PREVIEW_TASK_LOCK, TASK_LOCK } from './lock-words'

/** What a locked task says: waiting on its sprint's kickoff, or on the work before it. */
export function taskLockWords(task: Pick<Task, 'is_preview'>) {
  return task.is_preview ? PREVIEW_TASK_LOCK : TASK_LOCK
}

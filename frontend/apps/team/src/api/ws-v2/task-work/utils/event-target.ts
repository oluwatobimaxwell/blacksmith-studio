import { sessionTarget, taskTarget, type ChatTarget } from '@/api/hooks/chat'
import type { ChatIds } from '../types'

/** Whose work a live event is about, as the studio's calls name it: the ticket's, or the project session's. */
export function eventTarget(projectId: string, data: ChatIds): ChatTarget {
  return data.task_id ? taskTarget(data.task_id) : sessionTarget(projectId, data.session_id ?? '')
}

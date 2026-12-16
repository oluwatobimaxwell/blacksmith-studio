import { maxBy } from 'lodash-es'
import type { Task } from '@blacksmith/api'
import type { ChannelMessage } from '../../../realtime'
import type { TicketLiveEvent } from '../types'

type SentTask = Omit<Task, 'capabilities'>

/** When a copy of the ticket was written, so copies are ranked by the ticket's own clock rather than by when they
 *  arrived. An unreadable time ranks oldest. */
function writtenAt(task: SentTask): number {
  return Date.parse(task.updated_at) || 0
}

/** The copies of the ticket one message carries: the ticket alone, or its place in its sprint's list. */
function copiesIn(data: TicketLiveEvent | undefined, taskId: string): SentTask[] {
  if (data?.action === 'task') return data.task_id === taskId ? [data.task] : []
  if (data?.action === 'tasks') return data.tasks.filter((task) => task.id === taskId)
  return []
}

/** The newest copy of the ticket the socket sent, on its own or in its sprint's list. Of two written at the same
 *  moment, the one that arrived later wins. */
export function sentTask(messages: readonly ChannelMessage<TicketLiveEvent>[], taskId: string): SentTask | undefined {
  const copies = messages.flatMap((message) => copiesIn(message.data, taskId))
  return maxBy([...copies].reverse(), writtenAt)
}

/**
 * The ticket: whichever is newer of the socket's latest word on it and the page's own copy, so a page copy fetched
 * after the last message is never overwritten by an older one. A tie goes to the socket, which may carry changes
 * around the ticket that did not touch its time. What this viewer may do, and their chat on it, stay the page's: they
 * are theirs alone, and the project's channel does not carry them.
 */
export function liveTask(
  messages: readonly ChannelMessage<TicketLiveEvent>[],
  taskId: string,
  dbTask: Task | undefined,
): Task | undefined {
  if (!dbTask) return dbTask
  const sent = sentTask(messages, taskId)
  if (!sent || writtenAt(sent) < writtenAt(dbTask)) return dbTask
  return { ...sent, capabilities: dbTask.capabilities, chat_session_id: dbTask.chat_session_id }
}

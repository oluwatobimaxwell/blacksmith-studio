import { useMemo } from 'react'
import type { Task } from '@blacksmith/api'
import { useTicketLiveMessages } from './use-ticket-live-messages'
import { liveTask } from './utils/live-task'

/** The ticket, kept current by the project's channel as its work changes it. */
export function useLiveTask(projectId: string, taskId: string, dbTask: Task | undefined): Task | undefined {
  const messages = useTicketLiveMessages(projectId)
  return useMemo(() => liveTask(messages, taskId, dbTask), [messages, taskId, dbTask])
}

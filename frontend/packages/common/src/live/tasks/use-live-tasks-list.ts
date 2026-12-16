import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '../../realtime'
import { useKeptById } from '../../hooks/use-kept-by-id'
import { useTasksList } from '../../queries/tasks'
import type { TicketLiveEvent } from './types'
import { liveTasksPage } from './utils/live-tasks-page'

const taskId = (task: { id: string }) => task.id

type Options = Parameters<typeof useTasksList>[0] & { projectId: string }

/** A sprint's tickets, kept current by the project's channel. */
export function useLiveTasksList({ projectId, ...options }: Options) {
  const query = useTasksList(options)
  const sprintId = options.sprintId ?? ''
  // Only the newest list for this sprint: every other TaskLive message, and
  // every older list, would redraw the page for nothing.
  const { lastMessage } = useWebsocket<TicketLiveEvent, never>(
    ChannelKind.Project,
    sprintId ? projectId : '',
    EventType.TaskLive,
    { limit: 1, where: { action: 'tasks', sprint_id: sprintId } },
  )
  const sent = lastMessage?.data.action === 'tasks' ? lastMessage.data : undefined
  const page = useMemo(
    () => liveTasksPage(sent, { status: options.status, assigneeUserId: options.assigneeUserId }, query.data),
    [sent, options.status, options.assigneeUserId, query.data],
  )
  // A ticket that did not change keeps its object, so its card can skip.
  const results = useKeptById(page?.results, taskId)
  const data = useMemo(
    () => (page && results && results !== page.results ? { ...page, results: [...results] } : page),
    [page, results],
  )
  return { ...query, data }
}

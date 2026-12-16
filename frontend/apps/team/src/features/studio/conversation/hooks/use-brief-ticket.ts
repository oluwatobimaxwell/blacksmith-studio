import { useParams } from 'react-router-dom'
import { sessionTarget } from '@/api/hooks/chat'
import { useTaskByCode, useTaskDetail } from '@/api/hooks/tasks'
import { useLiveTask } from '@/api/ws-v2'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { useOpenTicketsTab } from '../../tickets/hooks/use-open-tickets-tab'
import type { TaskBrief } from '../utils/task-brief'

/** A handed-on ticket as it stands now, kept live, and where it opens: whole in the Tickets tab, in the codebase
 *  studio on a chat (`onOpen`); its page anywhere else (`href`). Read by its id, or, for a brief written before tickets carried them, by
 *  its code on the project; nothing until it is known. */
export function useBriefTicket(brief: TaskBrief) {
  const p = useBuildPath()
  const { projectId = '' } = useCurrentProject()
  const { sessionId } = useParams<{ sessionId?: string }>()
  const found = useTaskByCode(projectId, brief.code, !brief.taskId)
  const taskId = brief.taskId || found?.id || ''
  const detail = useTaskDetail({ taskId, enabled: Boolean(brief.taskId) })
  const task = useLiveTask(projectId, taskId, detail.data ?? found ?? undefined) ?? null
  const sprintId = brief.sprintId || task?.sprint || ''
  const openTab = useOpenTicketsTab(sessionId ? sessionTarget(projectId, sessionId) : null)
  const onOpen = taskId && openTab ? () => openTab(taskId) : null
  const href = taskId && !onOpen && sprintId ? p.build(Path.TaskDetail, { sprintId, taskId }) : null
  return { task, href, onOpen }
}

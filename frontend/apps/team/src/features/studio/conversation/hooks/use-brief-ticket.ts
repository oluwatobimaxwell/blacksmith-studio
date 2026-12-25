import { useTaskByCode, useTaskDetail } from '@/api/hooks/tasks'
import { useLiveTask } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { useTicketDrawer } from '@/shared/ticket-link'
import type { TaskBrief } from '../utils/task-brief'

/** A handed-on ticket as it stands now, kept live, and the link opening it in the drawer over the chat. Read by its id,
 *  or, for a brief written before tickets carried them, by its code on the project; nothing until it is known. */
export function useBriefTicket(brief: TaskBrief) {
  const { projectId = '' } = useCurrentProject()
  const drawer = useTicketDrawer()
  const found = useTaskByCode(projectId, brief.code, !brief.taskId)
  const taskId = brief.taskId || found?.id || ''
  const detail = useTaskDetail({ taskId, enabled: Boolean(brief.taskId) })
  const task = useLiveTask(projectId, taskId, detail.data ?? found ?? undefined) ?? null
  return { task, href: taskId ? drawer.hrefOf(taskId) : null }
}

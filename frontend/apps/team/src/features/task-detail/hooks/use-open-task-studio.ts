import type { Task } from '@blacksmith/api'
import { useNavigate } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useStudioGo } from '@/stores'

/** Opens a ticket's work in the studio: straight on its chat when the ticket says which, else through its studio
 *  address, which finds the chat or puts the ticket in the composer. Nothing for a ticket on no sprint. */
export function useOpenTaskStudio(task: Pick<Task, 'id' | 'sprint' | 'chat_session_id'>) {
  const navigate = useNavigate()
  const p = useBuildPath()
  const go = useStudioGo()
  return () => {
    if (task.chat_session_id) return go(task.chat_session_id)
    if (task.sprint) navigate(p.build(Path.TaskStudio, { sprintId: task.sprint, taskId: task.id }))
  }
}

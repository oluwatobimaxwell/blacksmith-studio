import { useNavigate } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'

interface UseTaskEditArgs {
  sprintId: string | undefined
  taskId: string | undefined
  isReadOnly: boolean
}

/** Opens the task's document to change it, for someone who manages the project's sprints while its sprint is open;
 *  undefined for everyone else. */
export function useTaskEdit({ sprintId, taskId, isReadOnly }: UseTaskEditArgs): (() => void) | undefined {
  const navigate = useNavigate()
  const p = useBuildPath()
  const { project } = useCurrentProject()
  if (!project?.can_manage_sprints || isReadOnly || !sprintId || !taskId) return undefined
  return () => navigate(p.build(Path.TaskEdit, { sprintId, taskId }))
}

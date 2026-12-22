import { useState } from 'react'
import { parseApiError, TaskStatusEnum, type Task } from '@blacksmith/api'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useMoveTask } from '@/api/hooks/tasks'
import { useCurrentProject } from '@/shared/hooks'
import type { SprintTarget } from '@/shared/utils/sprint-targets'

interface UseTaskMoveArgs {
  task: Task | undefined
  sprintId: string | undefined
  isReadOnly: boolean
}

/** Moving the ticket to another sprint or the backlog, for someone who plans the project's sprints, while it is not
 *  done. It stays open where it is, on its new sprint. */
export function useTaskMove({ task, sprintId, isReadOnly }: UseTaskMoveArgs) {
  const { project } = useCurrentProject()
  const dialog = useDisclosure()
  const toast = useToast()
  const move = useMoveTask(task?.id ?? '')
  const [error, setError] = useState<string | null>(null)
  const canMove = Boolean(project?.can_manage_sprints && !isReadOnly && task && task.status !== TaskStatusEnum.DONE)

  return {
    /** Opens the picker; undefined for someone who cannot move it. */
    open: canMove ? dialog.onOpen : undefined,
    isOpen: dialog.isOpen,
    close: () => {
      setError(null)
      dialog.onClose()
    },
    excludeSprintId: sprintId,
    isMoving: move.isPending,
    error,
    moveTo: (target: SprintTarget) => {
      if (!task) return
      setError(null)
      move.mutate(
        { path: { id: task.id }, body: { sprint_id: target.id } },
        {
          onSuccess: () => {
            dialog.onClose()
            toast({ intent: 'success', title: `Moved to ${target.label}` })
          },
          onError: (err) => setError(parseApiError(err).message),
        },
      )
    },
  }
}

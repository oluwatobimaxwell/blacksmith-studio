import type { ReactElement } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import { TaskStatusEnum, type Task } from '@blacksmith/api'
import { useTransitionTask } from '@/api/hooks/tasks'
import { useDoneTransition } from '@/shared/hooks'

interface UseTaskActionsArgs {
  task: Task | undefined
}

interface TaskActionsResult {
  changeStatus: (status: TaskStatusEnum) => void
  isTransitioning: boolean
  /** JSX to mount for the completion-note dialog. Rendered inline by
   *  the caller — the hook owns the open/close state. */
  doneDialog: ReactElement
}

export function useTaskActions({ task }: UseTaskActionsArgs): TaskActionsResult {
  const toast = useToast()
  const transition = useTransitionTask()
  const done = useDoneTransition()

  const changeStatus = (status: TaskStatusEnum) => {
    if (!task || task.status === status) return
    if (status === TaskStatusEnum.DONE) {
      // Route through the done-transition hook so no-PR tasks open
      // the completion-note dialog before the mutation fires.
      done.attempt(task, {
        onError: (message) =>
          toast({
            intent: 'danger',
            title: 'Could not mark done',
            description: message,
          }),
      })
      return
    }
    transition.mutate(
      { taskId: task.id, status },
      {
        onError: (error) =>
          toast({
            intent: 'danger',
            title: 'Could not update status',
            description: error.message,
          }),
      },
    )
  }

  return {
    changeStatus,
    isTransitioning: transition.isPending || done.isPending,
    doneDialog: done.dialog,
  }
}

export type TaskActions = ReturnType<typeof useTaskActions>

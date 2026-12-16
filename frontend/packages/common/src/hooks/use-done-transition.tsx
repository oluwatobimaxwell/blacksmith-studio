import { useCallback, useState, type ReactElement } from 'react'
import { TaskStatusEnum, type Task, getErrorMessage } from '@blacksmith/api'
import { useTransitionTask } from '../queries/tasks'
import { CompletionNoteDialog } from '../completion-note-dialog'

interface AttemptOptions {
  onSuccess?: () => void
  onError?: (message: string) => void
  /** Fired if the user cancels the note dialog without submitting.
   *  Lets an optimistic-drag caller revert the card back. */
  onCancelled?: () => void
}

interface UseDoneTransitionResult {
  attempt: (task: Task, options?: AttemptOptions) => void
  isPending: boolean
  dialog: ReactElement
}

/**
 * Shared "move a task to done" flow used by the sprint board (drag)
 * and the task-detail page (button).
 *
 *   - PR-linked task → fires the transition immediately. The backend
 *     `DoneGate` handles approval-status refusals with a structured
 *     400 that we surface via `onError`.
 *   - No PR       → opens the `CompletionNoteDialog` for the user to
 *     write what they did. Submit fires the transition with the note
 *     attached; cancel triggers `onCancelled` so drag flows can
 *     revert the optimistic move.
 *
 * The dialog JSX is returned as `dialog` — mount it once wherever the
 * hook is used.
 */
export function useDoneTransition(): UseDoneTransitionResult {
  const transition = useTransitionTask()
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null)
  const [pendingOptions, setPendingOptions] = useState<AttemptOptions | null>(null)

  const fire = useCallback(
    (taskId: string, note: string | undefined, options?: AttemptOptions) => {
      transition.mutate(
        {
          taskId,
          status: TaskStatusEnum.DONE,
          ...(note !== undefined ? { completionNote: note } : {}),
        },
        {
          onSuccess: () => options?.onSuccess?.(),
          onError: (error: unknown) => {
            const detail = getErrorMessage(error) || 'Something went wrong. Try again.'
            options?.onError?.(detail)
          },
        },
      )
    },
    [transition],
  )

  const attempt = useCallback(
    (task: Task, options?: AttemptOptions) => {
      if (task.github_pr_number == null) {
        setPendingTaskId(task.id)
        setPendingOptions(options ?? null)
        return
      }
      fire(task.id, undefined, options)
    },
    [fire],
  )

  const handleClose = useCallback(() => {
    const opts = pendingOptions
    setPendingTaskId(null)
    setPendingOptions(null)
    opts?.onCancelled?.()
  }, [pendingOptions])

  const handleSubmit = useCallback(
    (note: string) => {
      const taskId = pendingTaskId
      const opts = pendingOptions
      if (!taskId) return
      fire(taskId, note, {
        ...opts,
        onSuccess: () => {
          setPendingTaskId(null)
          setPendingOptions(null)
          opts?.onSuccess?.()
        },
        onError: (message) => {
          setPendingTaskId(null)
          setPendingOptions(null)
          opts?.onError?.(message)
        },
      })
    },
    [pendingTaskId, pendingOptions, fire],
  )

  const dialog = (
    <CompletionNoteDialog
      isOpen={pendingTaskId !== null}
      onClose={handleClose}
      onSubmit={handleSubmit}
      isSubmitting={transition.isPending}
    />
  )

  return {
    attempt,
    isPending: transition.isPending,
    dialog,
  }
}

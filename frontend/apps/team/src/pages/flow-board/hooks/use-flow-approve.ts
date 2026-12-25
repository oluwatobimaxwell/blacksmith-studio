import { useCallback } from 'react'
import { getErrorMessage, type Task } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useFlowMerge } from '@/api/hooks/flow'
import { useDoneTransition } from '@/shared/hooks'

/** The owner approving a ticket in Deploy: its open pull request merges in the same step, which finishes it; one with
 *  no pull request closes with a completion note. GitHub's or the server's refusal is shown, and the ticket stays. Mount
 *  `dialog` beside what calls `approve`. */
export function useFlowApprove() {
  const merge = useFlowMerge()
  const done = useDoneTransition()
  const toast = useToast()

  const approve = useCallback(
    (task: Task) => {
      const refused = (message: string) =>
        toast({ intent: 'danger', title: `${task.code} is still in Deploy`, description: message })
      if (task.pull_request_status !== 'open') {
        done.attempt(task, { onError: refused })
        return
      }
      merge.mutate(
        { path: { id: task.id } },
        {
          onSuccess: () => toast({ intent: 'success', title: `${task.code} merged` }),
          onError: (error) => refused(getErrorMessage(error)),
        },
      )
    },
    [merge, done, toast],
  )

  // The ticket whose merge is on its way, so only its own button waits.
  const approvingId = merge.isPending ? (merge.variables?.path.id ?? null) : null
  return { approve, approvingId, dialog: done.dialog }
}

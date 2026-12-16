import { tasksTeammateCreateMutation, useApiMutation } from '@blacksmith/api'
import { taskInvalidationKeys, type MutateCallbacks } from '@blacksmith/common/queries/tasks'
import { track } from '@/shared/measurement'

interface Options {
  /** Once the agent is on it, whether or not the control that asked is still there: putting it on can take that
   *  control away as the ticket reloads, and a per-call callback dies with it. */
  onAssigned?: () => void
}

/**
 * Puts the agent on a task. The body names no agent, which is what asks the backend to pick one from the ticket's
 * domain. Separate from `useAssignTask`: who does the work, not who owns it.
 */
export function useAssignAgent({ onAssigned }: Options = {}) {
  const mutation = useApiMutation({
    ...tasksTeammateCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
    onSuccess: (_data, variables) => {
      track('task_teammate_assigned', { task: variables.path.id, assigned: true })
      onAssigned?.()
    },
  })
  return {
    ...mutation,
    mutate: (taskId: string, cbs?: MutateCallbacks) => mutation.mutate({ path: { id: taskId }, body: {} }, cbs),
  }
}

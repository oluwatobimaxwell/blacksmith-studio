import { useToast } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useAssignAgent } from '@/api/hooks/tasks'

/** Putting the agent on a ticket, then `onAssigned`, such as opening its studio; saying so when it does not take. The
 *  backend picks which of its agents does the work. */
export function useTaskAgent(task: Pick<Task, 'id'>, onAssigned?: () => void) {
  const toast = useToast()
  const assign = useAssignAgent({ onAssigned })
  return {
    isPending: assign.isPending,
    assign: () =>
      assign.mutate(task.id, {
        onError: (error) =>
          toast({ intent: 'danger', title: "Couldn't put the agent on it", description: error.message }),
      }),
  }
}

import { useQueryClient } from '@tanstack/react-query'
import { tasksDomainCreateMutation, tasksRetrieveQueryKey, useApiMutation, type DomainEnum } from '@blacksmith/api'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

interface ChangeTaskDomainPayload {
  taskId: string
  domain: DomainEnum
}

/** Change the kind of work a task is, on its own. */
export function useChangeTaskDomain() {
  const queryClient = useQueryClient()
  const mutation = useApiMutation({ ...tasksDomainCreateMutation(), invalidateKeys: taskInvalidationKeys() })
  return {
    ...mutation,
    change: ({ taskId, domain }: ChangeTaskDomainPayload, onError: (error: Error) => void) =>
      mutation.mutate(
        { path: { id: taskId }, body: { domain } },
        {
          onSuccess: (task) => queryClient.setQueryData(tasksRetrieveQueryKey({ path: { id: taskId } }), task),
          onError,
        },
      ),
  }
}

import { useQueryClient } from '@tanstack/react-query'
import {
  projectsDestroyMutation,
  projectsListQueryKey,
  projectsRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * DELETEs a project. Invalidates the projects list and removes the
 * project detail query on settle so a stale read can't surface the
 * deleted row.
 */
export function useDeleteProject() {
  const queryClient = useQueryClient()

  return useApiMutation({
    ...projectsDestroyMutation(),
    onSettled: (_data, _err, variables) => {
      queryClient.removeQueries({
        queryKey: projectsRetrieveQueryKey({ path: { id: variables.path.id } }),
      })
      queryClient.invalidateQueries({ queryKey: projectsListQueryKey() })
    },
  })
}

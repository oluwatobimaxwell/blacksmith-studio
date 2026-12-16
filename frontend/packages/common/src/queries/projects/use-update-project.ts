import { useQueryClient } from '@tanstack/react-query'
import {
  type Project,
  projectsListQueryKey,
  projectsPartialUpdateMutation,
  projectsRetrieveQueryKey,
  projectsTestEnvironmentRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * PATCHes a project. Optimistically updates the cached project detail and
 * invalidates the project list on settle.
 */
export function useUpdateProject() {
  const queryClient = useQueryClient()

  return useApiMutation({
    ...projectsPartialUpdateMutation(),
    onMutate: async (variables) => {
      const detailKey = projectsRetrieveQueryKey({ path: { id: variables.path.id } })
      await queryClient.cancelQueries({ queryKey: detailKey })
      const previous = queryClient.getQueryData<Project>(detailKey)
      if (previous) {
        queryClient.setQueryData<Project>(detailKey, {
          ...previous,
          ...(variables.body ?? {}),
        })
      }
      return { previous, detailKey }
    },
    onError: (_err, _vars, ctx) => {
      const c = ctx as { previous?: Project; detailKey: unknown[] } | undefined
      if (c?.previous) queryClient.setQueryData(c.detailKey, c.previous)
    },
    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({
        queryKey: projectsRetrieveQueryKey({ path: { id: variables.path.id } }),
      })
      queryClient.invalidateQueries({ queryKey: projectsListQueryKey() })
      queryClient.invalidateQueries({
        queryKey: projectsTestEnvironmentRetrieveQueryKey({ path: { project_id: variables.path.id } }),
      })
    },
  })
}

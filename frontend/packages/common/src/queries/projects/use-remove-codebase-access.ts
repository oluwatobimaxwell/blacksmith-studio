import {
  projectsCodebaseAccessRemoveDestroyMutation,
  projectsCodebaseAccessRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Remove the codebase from our servers entirely — deletes the
 * on-disk clone and its row. Non-destructive to the
 * GitHub repo; a later rebuild re-clones from scratch. Invalidates the
 * codebase-access status so the panel flips back to "not built yet".
 */
export function useRemoveCodebaseAccess(projectId: string | undefined) {
  return useApiMutation({
    ...projectsCodebaseAccessRemoveDestroyMutation(),
    invalidateKeys: [
      projectsCodebaseAccessRetrieveQueryKey({
        path: { id: projectId ?? '' },
      }),
    ],
  })
}

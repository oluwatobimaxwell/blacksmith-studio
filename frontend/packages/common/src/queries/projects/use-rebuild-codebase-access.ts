import {
  projectsCodebaseAccessRebuildCreateMutation,
  projectsCodebaseAccessRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Kick off a fresh sandbox build. The server flips the snapshot to
 * PENDING immediately and enqueues the study task on the `codebase`
 * Celery queue; the FE's `useCodebaseAccess` poll catches the
 * PENDING → READY / FAILED transition.
 */
export function useRebuildCodebaseAccess(projectId: string | undefined) {
  return useApiMutation({
    ...projectsCodebaseAccessRebuildCreateMutation(),
    invalidateKeys: [
      projectsCodebaseAccessRetrieveQueryKey({
        path: { id: projectId ?? '' },
      }),
    ],
  })
}

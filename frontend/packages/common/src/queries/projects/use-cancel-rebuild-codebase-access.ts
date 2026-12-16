import {
  projectsCodebaseAccessCancelRebuildCreateMutation,
  projectsCodebaseAccessRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Cancel an in-flight (or stuck) sandbox build. The server revokes
 * the underlying Celery task and flips the snapshot to FAILED so the
 * "Rebuilding…" banner unsticks. 409 comes back when there's no
 * study currently pending.
 */
export function useCancelRebuildCodebaseAccess(projectId: string | undefined) {
  return useApiMutation({
    ...projectsCodebaseAccessCancelRebuildCreateMutation(),
    invalidateKeys: [
      projectsCodebaseAccessRetrieveQueryKey({
        path: { id: projectId ?? '' },
      }),
    ],
  })
}

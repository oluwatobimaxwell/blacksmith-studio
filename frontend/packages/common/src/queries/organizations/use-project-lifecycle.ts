import { useToast } from '@blacksmith/ui-kit'
import {
  organizationsProjectsDestroyMutation,
  organizationsWorkspaceProjectArchiveMutation,
  organizationsWorkspaceProjectRestoreMutation,
  organizationsWorkspaceProjectsListQueryKey,
  organizationsWorkspaceProjectsRetrieveQueryKey,
  parseApiError,
  useApiMutation,
} from '@blacksmith/api'

export interface ProjectLifecycle {
  archive: () => void
  restore: () => void
  remove: () => void
  isWorking: boolean
}

/**
 * The three things an admin can do to a project itself: put it down,
 * take it back, or delete it.
 *
 * All three change the list this project was opened from, so they
 * share one invalidation. Deleting refuses when something is holding
 * the project, and the server says what — this only carries the
 * message through.
 */
export function useProjectLifecycle(
  orgId: string,
  projectId: string,
  { onRemoved }: { onRemoved?: () => void } = {},
): ProjectLifecycle {
  const toast = useToast()
  const path = { org_id: orgId, project_id: projectId }
  const invalidateKeys = [
    organizationsWorkspaceProjectsListQueryKey({
      path: { org_id: orgId },
    }).slice(0, 1),
    organizationsWorkspaceProjectsRetrieveQueryKey({ path }),
  ]

  const fail = (title: string) => (error: unknown) =>
    toast({
      intent: 'danger',
      title,
      description: parseApiError(error).message,
    })

  const archive = useApiMutation({
    ...organizationsWorkspaceProjectArchiveMutation(),
    invalidateKeys,
  })
  const restore = useApiMutation({
    ...organizationsWorkspaceProjectRestoreMutation(),
    invalidateKeys,
  })
  const remove = useApiMutation({
    ...organizationsProjectsDestroyMutation(),
    invalidateKeys,
  })

  return {
    isWorking: archive.isPending || restore.isPending || remove.isPending,
    archive: () =>
      archive.mutate(
        { path },
        {
          onSuccess: () => toast({ intent: 'success', title: 'Project archived' }),
          onError: fail("Couldn't archive"),
        },
      ),
    restore: () =>
      restore.mutate(
        { path },
        {
          onSuccess: () => toast({ intent: 'success', title: 'Project restored' }),
          onError: fail("Couldn't restore"),
        },
      ),
    remove: () =>
      remove.mutate(
        { path },
        {
          onSuccess: () => {
            toast({ intent: 'success', title: 'Project deleted' })
            onRemoved?.()
          },
          onError: fail("Couldn't delete"),
        },
      ),
  }
}

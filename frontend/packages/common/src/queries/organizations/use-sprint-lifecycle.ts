import { useToast } from '@blacksmith/ui-kit'
import {
  organizationsProjectSprintArchiveMutation,
  organizationsProjectSprintDestroyMutation,
  organizationsProjectSprintReopenMutation,
  organizationsProjectSprintsListQueryKey,
  parseApiError,
  useApiMutation,
} from '@blacksmith/api'

export interface SprintLifecycle {
  archive: (sprintId: string) => void
  reopen: (sprintId: string) => void
  remove: (sprintId: string) => void
  isWorking: boolean
}

/**
 * The three things an admin can do to a sprint: put it down, take it
 * back, or drop it.
 *
 * Every one of them changes the list behind the panel, so they share
 * one invalidation — and one place to say what went wrong, because
 * the server refuses some of these on purpose (a live sprint is
 * archived before it is deleted, so its trail survives).
 */
export function useSprintLifecycle(
  orgId: string,
  projectId: string,
  { onRemoved }: { onRemoved?: () => void } = {},
): SprintLifecycle {
  const toast = useToast()
  const listKey = organizationsProjectSprintsListQueryKey({
    path: { org_id: orgId, project_id: projectId },
  })
  // The list is paged, so the key carries a page; invalidating the
  // operation covers every page of it.
  const invalidateKeys = [listKey.slice(0, 1)]

  const fail = (title: string) => (error: unknown) =>
    toast({
      intent: 'danger',
      title,
      description: parseApiError(error).message,
    })

  const archive = useApiMutation({
    ...organizationsProjectSprintArchiveMutation(),
    invalidateKeys,
  })
  const reopen = useApiMutation({
    ...organizationsProjectSprintReopenMutation(),
    invalidateKeys,
  })
  const remove = useApiMutation({
    ...organizationsProjectSprintDestroyMutation(),
    invalidateKeys,
  })

  const path = (sprintId: string) => ({
    org_id: orgId,
    project_id: projectId,
    sprint_id: sprintId,
  })

  return {
    isWorking: archive.isPending || reopen.isPending || remove.isPending,
    archive: (sprintId) =>
      archive.mutate(
        { path: path(sprintId) },
        {
          onSuccess: () => toast({ intent: 'success', title: 'Sprint archived' }),
          onError: fail("Couldn't archive"),
        },
      ),
    reopen: (sprintId) =>
      reopen.mutate(
        { path: path(sprintId) },
        {
          onSuccess: () => toast({ intent: 'success', title: 'Sprint reopened' }),
          onError: fail("Couldn't reopen"),
        },
      ),
    remove: (sprintId) =>
      remove.mutate(
        { path: path(sprintId) },
        {
          onSuccess: () => {
            toast({ intent: 'success', title: 'Sprint deleted' })
            onRemoved?.()
          },
          onError: fail("Couldn't delete"),
        },
      ),
  }
}

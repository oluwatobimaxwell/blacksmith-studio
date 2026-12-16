import { useQueryClient } from '@tanstack/react-query'
import {
  sprintsArchiveCreateMutation,
  sprintsCompleteWhenReadyCreateMutation,
  sprintsDestroyMutation,
  sprintsRetrieveQueryKey,
  sprintsStartWhenReadyCreateMutation,
  useApiMutation,
} from '@blacksmith/api'
import { track } from '../../measurement'
import { sprintCountsQueryKeyPrefix, sprintsListQueryKeyPrefix } from './use-sprints'

interface MutateCallbacks {
  onSuccess?: () => void
  onError?: (error: Error) => void
  onSettled?: () => void
}

interface SprintIdPayload {
  sprintId: string
}

/** Apprentice-driven completion. Server gates on "active + zero open
 *  tasks"; the UI only surfaces this when those are already true. */
export function useCompleteSprintWhenReady() {
  const queryClient = useQueryClient()
  const mutation = useApiMutation({
    ...sprintsCompleteWhenReadyCreateMutation(),
    invalidateKeys: [sprintsListQueryKeyPrefix(), sprintCountsQueryKeyPrefix()],
    onSuccess: (_data, variables) => {
      track('sprint_completed', { sprint: variables.path.id })
      queryClient.invalidateQueries({
        queryKey: sprintsRetrieveQueryKey({
          path: { id: variables.path.id },
        }),
      })
    },
  })
  return {
    ...mutation,
    mutate: (payload: SprintIdPayload, cbs?: MutateCallbacks) =>
      mutation.mutate({ path: { id: payload.sprintId } }, cbs),
  }
}

/** Apprentice-driven start. Flips `planned → active`, alongside any
 *  sprint already running. */
export function useStartSprintWhenReady() {
  const queryClient = useQueryClient()
  const mutation = useApiMutation({
    ...sprintsStartWhenReadyCreateMutation(),
    invalidateKeys: [sprintsListQueryKeyPrefix(), sprintCountsQueryKeyPrefix()],
    onSuccess: (_data, variables) => {
      track('sprint_started', { sprint: variables.path.id })
      // Sprint detail lives under a per-id retrieve key. Without this
      // extra invalidation, the sprint page keeps the stale `planned`
      // status and the "Ready to start" banner won't dismiss until a
      // hard reload.
      queryClient.invalidateQueries({
        queryKey: sprintsRetrieveQueryKey({
          path: { id: variables.path.id },
        }),
      })
    },
  })
  return {
    ...mutation,
    mutate: (payload: SprintIdPayload, cbs?: MutateCallbacks) =>
      mutation.mutate({ path: { id: payload.sprintId } }, cbs),
  }
}

/** Apprentice-driven archive via `POST /api/sprints/<id>/archive/`.
 *  Accepts the sprint from any status — the only sprint-state action
 *  that doesn't gate on a specific starting status, so the UI doesn't
 *  need to disable it conditionally. Idempotent when the sprint is
 *  already archived. Reversible from the agent side via reopen. */
export function useArchiveSprint(sprintId: string | undefined) {
  const mutation = useApiMutation({
    ...sprintsArchiveCreateMutation(),
    invalidateKeys: [
      sprintsListQueryKeyPrefix(),
      sprintCountsQueryKeyPrefix(),
      sprintsRetrieveQueryKey({ path: { id: sprintId ?? '' } }),
    ],
  })
  return {
    ...mutation,
    mutate: (payload: SprintIdPayload, cbs?: MutateCallbacks) =>
      mutation.mutate({ path: { id: payload.sprintId } }, cbs),
  }
}

/** Apprentice-driven hard delete via `DELETE /api/sprints/<id>/`.
 *  Allowed from `planned` and `archived` only — the server returns
 *  400 otherwise. UI should only surface this when the sprint is in
 *  one of those states. Returns 204; downstream caller typically
 *  navigates away on success since the detail page has nothing left
 *  to render. */
export function useDeleteSprint() {
  const mutation = useApiMutation({
    ...sprintsDestroyMutation(),
    invalidateKeys: [sprintsListQueryKeyPrefix(), sprintCountsQueryKeyPrefix()],
  })
  return {
    ...mutation,
    mutate: (payload: SprintIdPayload, cbs?: MutateCallbacks) =>
      mutation.mutate({ path: { id: payload.sprintId } }, cbs),
  }
}

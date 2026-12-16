import {
  sprintsCountsRetrieveOptions,
  sprintsCountsRetrieveQueryKey,
  sprintsListOptions,
  sprintsListQueryKey,
  sprintsRetrieveOptions,
  useApiQuery,
  type SprintStatusEnum,
} from '@blacksmith/api'
import { queryKeyPrefix } from '../../utils/query-key-prefix'
import { MAX_PAGE_SIZE } from '../pagination'

/** Server-side filter — drives the underlying `?status=` query. */
export type SprintStatusFilter = SprintStatusEnum

interface UseSprintsListOptions {
  projectId: string | undefined
  status?: SprintStatusFilter
  enabled?: boolean
}

/** Prefix key matching every sprint list query — pass to
 *  `invalidateQueries` after any mutation that could change a sprint
 *  list (create / start / complete / archive / reopen / update). */
export function sprintsListQueryKeyPrefix() {
  return sprintsListQueryKey()
}

/** Prefix key for the counts envelope. */
export function sprintCountsQueryKeyPrefix() {
  return queryKeyPrefix(sprintsCountsRetrieveQueryKey({ query: { project_id: '' } }))
}

/**
 * Sprints scoped to a project and an optional status bucket. The
 * sprints page mounts this once per section (active / upcoming /
 * past / archived), letting the server own the partitioning.
 */
export function useSprintsList({ projectId, status, enabled = true }: UseSprintsListOptions) {
  return useApiQuery({
    ...sprintsListOptions({
      query: {
        project_id: projectId ?? '',
        ...(status ? { status } : {}),
      },
    }),
    enabled: enabled && !!projectId,
  })
}

/** Every sprint on a project, whatever its status, in one request: for
 *  naming a task's sprint and choosing between them. */
export function useProjectSprints(projectId: string | undefined) {
  return useApiQuery({
    ...sprintsListOptions({
      query: { project_id: projectId ?? '', page_size: MAX_PAGE_SIZE },
    }),
    enabled: !!projectId,
  })
}

/**
 * Every active sprint the caller can see, in one request.
 *
 * `project_id` is an optional filter on this endpoint and the
 * queryset is already scoped to the projects the caller belongs to,
 * so omitting it returns their live sprints across every project —
 * which is what a grid of project tiles needs. Asking per tile would
 * be one request per card for the same rows. One page covers it:
 * nobody is a member of more live sprints than the server's ceiling.
 */
export function useActiveSprints(enabled: boolean) {
  return useApiQuery({
    ...sprintsListOptions({
      query: { status: 'active', page_size: MAX_PAGE_SIZE },
    }),
    enabled,
  })
}

/**
 * `{ planned, active, completed, archived }` totals for a project —
 * drives the sprints menu badges + the page-level empty state.
 */
export function useSprintCounts(projectId: string | undefined) {
  return useApiQuery({
    ...sprintsCountsRetrieveOptions({
      query: { project_id: projectId ?? '' },
    }),
    enabled: !!projectId,
  })
}

/** Single sprint with members + task counts + full task list. */
export function useSprint(sprintId: string | undefined) {
  return useApiQuery({
    ...sprintsRetrieveOptions({
      path: { id: sprintId ?? '' },
    }),
    enabled: !!sprintId,
  })
}

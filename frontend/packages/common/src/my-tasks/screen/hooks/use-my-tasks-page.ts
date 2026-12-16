import { useCallback, useMemo } from 'react'
import type { Sprint } from '@blacksmith/api'
import { useCurrentProject } from '../../../hooks/use-current-project'
import { useStateParams } from '../../../hooks/use-state-params'
import { useProjectLinks } from '../../../project-links'
import { useProjectSprints } from '../../../queries'
import { useMyTasksList, type MyTaskStatus, type MyTasksState } from '../../../queries/tasks'
import { useTaskRuns, type TaskRunRow } from '../../../task-runs'
import { OPEN_STATUSES, myTasksSummary } from '../utils'

/** Rows per page: the API's own default, so the count and the pages agree. */
export const MY_TASKS_PAGE_SIZE = 20

/** The tab, page and filters the list keeps in the address, at their defaults. */
const MY_TASKS_PARAMS = { state: 'open', page: '1', sprint: '', status: '' }

export interface MyTaskListRow extends TaskRunRow {
  /** The task's sprint, when the project's sprints have loaded. */
  sprint: Sprint | null
}

/**
 * Every task assigned to you on the project, open or done, narrowed to
 * a sprint or a status when asked. The tab, the filters and the page
 * live in the URL, so a link lands where it was sent from; changing any
 * filter goes back to the first page.
 */
export function useMyTasksPage() {
  const { projectId, project } = useCurrentProject()
  const links = useProjectLinks()
  const [params, setParams] = useStateParams(MY_TASKS_PARAMS)
  const state: MyTasksState = params.state === 'done' ? 'done' : 'open'
  const page = Math.max(1, Number(params.page) || 1)
  const status =
    state === 'open' && OPEN_STATUSES.includes(params.status as MyTaskStatus)
      ? (params.status as MyTaskStatus)
      : undefined
  const sprintId = params.sprint || undefined

  const query = useMyTasksList({ projectId, state, page, sprintId, status })
  const sprintsQuery = useProjectSprints(projectId)
  const sprints = useMemo(() => sprintsQuery.data?.results ?? [], [sprintsQuery.data])
  const withRuns = useTaskRuns(query.data?.results ?? [])
  const rows = useMemo<MyTaskListRow[]>(
    () => withRuns.map((row) => ({ ...row, sprint: sprints.find((one) => one.id === row.task.sprint) ?? null })),
    [withRuns, sprints],
  )
  const total = query.data?.count ?? 0

  const setState = useCallback(
    (next: MyTasksState) => setParams({ state: next, status: undefined, page: undefined }),
    [setParams],
  )
  const setSprint = useCallback(
    (next: string) => setParams({ sprint: next || undefined, page: undefined }),
    [setParams],
  )
  const setStatus = useCallback(
    (next: string) => setParams({ status: next || undefined, page: undefined }),
    [setParams],
  )
  const setPage = useCallback((next: number) => setParams({ page: next === 1 ? undefined : String(next) }), [setParams])
  const hrefFor = useCallback(({ task }: TaskRunRow) => links.task(task.sprint, task.id), [links])

  return {
    projectName: project?.name,
    projectHref: links.project,
    sprintsHref: links.sprints,
    state,
    setState,
    sprints,
    sprintId: sprintId ?? '',
    setSprint,
    status: status ?? '',
    setStatus,
    rows,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / MY_TASKS_PAGE_SIZE)),
    setPage,
    isLoading: query.isLoading,
    summary: myTasksSummary(state, total, query.isLoading),
    hrefFor,
  }
}

/** Drops the list's tab, page and filters from the address, for when the list closes. */
export function useResetMyTasks() {
  const [, setParams] = useStateParams(MY_TASKS_PARAMS)
  return useCallback(
    () => setParams({ state: undefined, page: undefined, sprint: undefined, status: undefined }),
    [setParams],
  )
}

export type MyTasksPageView = ReturnType<typeof useMyTasksPage>

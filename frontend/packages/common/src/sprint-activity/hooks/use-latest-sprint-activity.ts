import { useMemo } from 'react'
import { useLiveSprintActivity } from '../../live'
import { groupActivity } from '../utils'

interface Options {
  projectId: string
  sprintId: string | undefined
  /** Lines to show once repeats are folded together. */
  shown: number
}

/** As many as the live feed carries, so folding repeats still leaves
 *  enough lines to fill `shown`. */
const FETCHED = 20

/** The sprint's latest activity as lines, repeats folded together. */
export function useLatestSprintActivity({ projectId, sprintId, shown }: Options) {
  const { data, isLoading } = useLiveSprintActivity({ projectId, sprintId, pageSize: FETCHED })
  const groups = useMemo(() => groupActivity(data?.results ?? []).slice(0, shown), [data, shown])
  return { groups, isLoading }
}

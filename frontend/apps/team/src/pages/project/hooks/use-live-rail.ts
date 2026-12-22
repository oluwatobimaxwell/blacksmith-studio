import { useMemo } from 'react'
import type { DeployTarget } from '@blacksmith/api'
import { useLatestSprintActivity } from '@blacksmith/common/sprint-activity'
import { liveRail } from '../utils'

/** How many activity lines to fetch before deploys are mixed in and the rail is cut to its length. */
const ACTIVITY_SHOWN = 10

/** The project as it moves, for the overview's live rail: the running sprint's latest activity, kept current by the
 *  project's channel, among each environment's newest deploy. */
export function useLiveRail(projectId: string, sprintId: string | undefined, environments: DeployTarget[]) {
  const { groups, isLoading } = useLatestSprintActivity({ projectId, sprintId, shown: ACTIVITY_SHOWN })
  const items = useMemo(() => liveRail(groups, environments), [groups, environments])
  return { items, isLoading }
}

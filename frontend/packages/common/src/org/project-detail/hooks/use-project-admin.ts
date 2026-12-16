import { useMemo } from 'react'
import type { DeveloperDailySummary } from '@blacksmith/api'
import { toProjectDeveloper, useProjectMembers, useProjectStandups } from '../data/use-org-project-reads'
import { buildActivity, buildRoster, type ActivityEntry, type RosterEntry } from '../utils'
import { firstErrorMessage } from '../utils/first-error-message'

// Bounded window: one fetch backs the roster and the activity feed.
const FEED_PAGE_SIZE = 100

export interface ProjectAdmin {
  isLoading: boolean
  errorMessage: string | undefined
  standups: DeveloperDailySummary[]
  roster: RosterEntry[]
  activity: ActivityEntry[]
}

/** The whole admin view's data in one read: who is on the project, and what they have been doing. */
export function useProjectAdmin(orgId: string, projectId: string): ProjectAdmin {
  const membersQ = useProjectMembers(orgId, projectId)
  const feedQ = useProjectStandups(orgId, projectId, { pageSize: FEED_PAGE_SIZE })

  const developers = useMemo(() => (membersQ.data ?? []).map(toProjectDeveloper), [membersQ.data])
  const standups = feedQ.standups

  return useMemo(
    () => ({
      isLoading: membersQ.isLoading || feedQ.isLoading,
      errorMessage: firstErrorMessage(membersQ.error, feedQ.error),
      standups,
      roster: buildRoster(developers, standups),
      activity: buildActivity(standups, developers),
    }),
    [developers, standups, membersQ.isLoading, membersQ.error, feedQ.isLoading, feedQ.error],
  )
}

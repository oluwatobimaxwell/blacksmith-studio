import { useMemo } from 'react'
import pluralize from 'pluralize'
import { useNotificationCounts } from '@/api/hooks/notifications'
import { useSecurityOverview } from '@/api/hooks/security'
import type { RailBadge } from '@/shared/components/studio-frame'
import { threatStanding } from '@/shared/utils'
import { Path } from '@/router/paths'

/** A page's count on the rail, with what it means in words. */
export type PrimaryNavBadge = Required<RailBadge> & { label: string }

/** The rail's badges, keyed by `Path`: the running and upcoming sprints from the notification counts, and the security
 *  threats open, red while any is critical or high and amber otherwise, from the security overview the home and the security page share. A page
 *  with nothing to count gets none. */
export function usePrimaryNavBadges(projectId: string): Partial<Record<Path, PrimaryNavBadge>> {
  const { data } = useNotificationCounts({ projectId })
  const security = useSecurityOverview(projectId, true)
  const threats = threatStanding(security.data?.open_by_severity)
  return useMemo(() => {
    const out: Partial<Record<Path, PrimaryNavBadge>> = {}
    if (threats) {
      out[Path.ProjectSecurity] = {
        tone: threats.tone,
        count: threats.count,
        label: `${pluralize('threat', threats.count, true)} open`,
      }
    }
    if (data?.has_active_sprint) {
      out[Path.Backlog] = {
        tone: 'accent',
        count: data.upcoming_sprints + data.active_sprints,
        label: 'Active sprint in progress',
      }
    }
    return out
  }, [data, threats])
}

import { projectsSecurityRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'
import { useReadAgainOn } from '@blacksmith/common/queries'
import { findingsChanged, type SecurityEvent } from '@/shared/utils'

/** Where the project's security stands: its latest scan, one under way, its open findings by severity. Read again
 *  each time a scan moves on, or with `onlyCounts` only when one ends or the findings are changed, as a reader of the
 *  counts alone needs. */
export function useSecurityOverview(projectId: string, onlyCounts = false) {
  const options = projectsSecurityRetrieveOptions({ path: { project_id: projectId } })
  useReadAgainOn<SecurityEvent>(
    ChannelKind.Project,
    projectId,
    EventType.Security,
    options.queryKey,
    undefined,
    onlyCounts ? findingsChanged : undefined,
  )
  return useApiQuery({ ...options, enabled: !!projectId })
}

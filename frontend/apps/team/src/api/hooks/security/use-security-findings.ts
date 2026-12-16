import { projectsSecurityFindingsListOptions, useApiQuery, type SecurityFindingStatusEnum } from '@blacksmith/api'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'
import { useReadAgainOn } from '@blacksmith/common/queries'
import { findingsChanged, type SecurityEvent } from '@/shared/utils'

/** The project's findings in one status, worst first, read again when a scan ends or someone changes them.
 *  Off when `isWanted` is false, as for a tab nobody is looking at. */
export function useSecurityFindings(projectId: string, status: SecurityFindingStatusEnum, isWanted = true) {
  const options = projectsSecurityFindingsListOptions({ path: { project_id: projectId }, query: { status } })
  useReadAgainOn<SecurityEvent>(
    ChannelKind.Project,
    projectId,
    EventType.Security,
    options.queryKey,
    undefined,
    findingsChanged,
  )
  return useApiQuery({ ...options, enabled: !!projectId && isWanted })
}

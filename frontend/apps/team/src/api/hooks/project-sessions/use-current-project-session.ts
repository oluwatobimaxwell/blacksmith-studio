import { projectSessionsCurrentRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { useReadAgainOnMine } from '@blacksmith/common/queries'
import { EventType } from '@blacksmith/common/realtime'
import type { SessionKind } from './session-kind'

/** The chat of a kind the person was last in on the project, made the first time they open it; read again when a
 *  teammate's plain chat hands work to a new one. */
export function useCurrentProjectSession(projectId: string, kind: SessionKind) {
  const options = projectSessionsCurrentRetrieveOptions({ query: { project: projectId, kind } })
  const query = useApiQuery({ ...options, enabled: !!projectId })
  useReadAgainOnMine(EventType.ProjectSession, options.queryKey, { project_id: projectId, kind })
  return query.data ?? null
}

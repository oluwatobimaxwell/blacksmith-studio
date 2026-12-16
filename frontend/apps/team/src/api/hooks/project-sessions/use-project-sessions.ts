import { projectSessionsListOptions, useApiQuery, type ProjectSession } from '@blacksmith/api'
import { useReadAgainOnMine } from '@blacksmith/common/queries'
import { EventType } from '@blacksmith/common/realtime'
import { useLiveSessionRuns } from '@/api/ws-v2'
import type { SessionKind } from './session-kind'

/** One empty list, so an empty read keeps its identity between renders. */
const NONE: ProjectSession[] = []

/** The person's chats of a kind on the project, the latest active first, each with where its latest run stands, kept
 *  live by the project's channel; read again when a teammate's plain chat hands work to a new one. */
export function useProjectSessions(projectId: string, kind: SessionKind) {
  const options = projectSessionsListOptions({ query: { project: projectId, kind } })
  const query = useApiQuery({ ...options, enabled: !!projectId })
  useReadAgainOnMine(EventType.ProjectSession, options.queryKey, { project_id: projectId, kind })
  const sessions = useLiveSessionRuns(projectId, query.data ?? NONE)
  return { sessions, isLoading: query.isLoading, isFetching: query.isFetching }
}

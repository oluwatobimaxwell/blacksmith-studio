import { projectSessionsWorkedOnListOptions, useApiQuery } from '@blacksmith/api'
import type { SessionKind } from './session-kind'

/** The person's latest chat of a kind that worked the ticket, null when none has; `isLoading` until that is known. */
export function useTicketChat(projectId: string, taskId: string, kind: SessionKind) {
  const query = useApiQuery({
    ...projectSessionsWorkedOnListOptions({ query: { project: projectId, task: taskId, kind } }),
    enabled: !!projectId && !!taskId,
  })
  return { session: query.data?.[0] ?? null, isLoading: query.isLoading, errorMessage: query.errorMessage ?? null }
}

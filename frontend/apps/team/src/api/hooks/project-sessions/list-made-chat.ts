import { projectSessionsListQueryKey, type ProjectSession } from '@blacksmith/api'
import type { QueryClient } from '@tanstack/react-query'
import { AGENT_SESSION_KIND } from './session-kind'

/** A code chat just made, put first in the project's chats at once, so the studio finds it before they are read again. */
export function listMadeChat(queryClient: QueryClient, projectId: string, made: ProjectSession) {
  queryClient.setQueryData<ProjectSession[]>(
    projectSessionsListQueryKey({ query: { project: projectId, kind: AGENT_SESSION_KIND } }),
    (listed = []) => [made, ...listed.filter((each) => each.id !== made.id)],
  )
}

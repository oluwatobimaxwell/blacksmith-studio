import { projectSessionsNewCodebasesListQueryKey, type ChatCodebase, type SessionApp } from '@blacksmith/api'
import type { QueryClient } from '@tanstack/react-query'

/** An app a project's new chat could work on, as its codebases list it: its name and icon, both '' before they are
 *  read. */
export function newChatApp(queryClient: QueryClient, projectId: string, appId: string): SessionApp {
  const codebases = queryClient.getQueryData<ChatCodebase[]>(
    projectSessionsNewCodebasesListQueryKey({ query: { project: projectId } }),
  )
  const codebase = codebases?.find((each) => each.id === appId)
  return { id: appId, name: codebase?.name ?? '', logo_url: codebase?.logo_url ?? '' }
}

import { projectSessionsNewCodebasesListQueryKey, type ChatCodebase } from '@blacksmith/api'
import type { QueryClient } from '@tanstack/react-query'

/** The name of an app a project's new chat could work on, as its codebases list it; '' before they are read. */
export function newChatAppName(queryClient: QueryClient, projectId: string, appId: string): string {
  const codebases = queryClient.getQueryData<ChatCodebase[]>(
    projectSessionsNewCodebasesListQueryKey({ query: { project: projectId } }),
  )
  return codebases?.find((codebase) => codebase.id === appId)?.name ?? ''
}

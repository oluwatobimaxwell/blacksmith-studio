import { projectSessionsCodebasesListOptions, useApiQuery } from '@blacksmith/api'

/** The codebases a code chat's Code tab can show, as the server lists them: the repository, the apps the chat works on,
 *  and those it could. Nothing without a chat (`sessionId` ''). */
export function useChatCodebases(sessionId: string) {
  return useApiQuery({
    ...projectSessionsCodebasesListOptions({ path: { id: sessionId } }),
    enabled: Boolean(sessionId),
  })
}

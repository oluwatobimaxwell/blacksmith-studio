import { useMemo } from 'react'
import {
  projectSessionsCodebasesListOptions,
  projectSessionsNewCodebasesListOptions,
  useApiQuery,
} from '@blacksmith/api'
import { useUnmadeChat } from '@/stores'
import { withDraftApps } from './with-draft-apps'

/** The codebases a code chat's Code tab can show, as the server lists them: the repository, the apps the chat works on,
 *  and those it could. Nothing without a chat (`sessionId` ''); for a new one before its first message, the project's,
 *  with the apps chosen for it on it. */
export function useChatCodebases(sessionId: string) {
  const draft = useUnmadeChat(sessionId)
  const made = useApiQuery({
    ...projectSessionsCodebasesListOptions({ path: { id: sessionId } }),
    enabled: Boolean(sessionId) && !draft,
  })
  const fresh = useApiQuery({
    ...projectSessionsNewCodebasesListOptions({ query: { project: draft?.projectId ?? '' } }),
    enabled: !!draft,
  })
  const listed = useMemo(() => (draft && fresh.data ? withDraftApps(fresh.data, draft.apps) : fresh.data), [draft, fresh.data])
  return draft ? { ...fresh, data: listed } : made
}

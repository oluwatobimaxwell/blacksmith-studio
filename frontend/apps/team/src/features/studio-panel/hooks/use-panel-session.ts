import { useStateParam } from '@blacksmith/common/hooks'
import { useCurrentProjectSession, useProjectSessions } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { CHAT_PARAM } from '../utils/panel-keys'
import type { ChatSource } from '../utils/chat-source'

/** The agent's chat the panel shows, kept in the URL (by the page, as the studio's path does, or else in the query)
 *  and the one they were last in by default, among their chats
 *  with it. One named that the list is still being read for, as a chat just handed work is, waits for it rather
 *  than showing the last one in its place. */
export function usePanelSession(projectId: string, source?: ChatSource) {
  const current = useCurrentProjectSession(projectId, AGENT_SESSION_KIND)
  const [queried, setQueried] = useStateParam(CHAT_PARAM, current?.id ?? '')
  const sessionId = source ? source.sessionId : queried
  const setSessionId = source ? source.show : setQueried
  const history = useProjectSessions(projectId, AGENT_SESSION_KIND)
  const named = history.sessions.find((each) => each.id === sessionId)
  const isAwaited = !named && !!sessionId && sessionId !== current?.id && history.isFetching
  const session = named ?? (isAwaited ? null : current)
  return {
    session: session ?? null,
    sessionId: sessionId || null,
    title: session?.title || 'New chat',
    sessions: history.sessions,
    isLoadingHistory: history.isLoading,
    show: setSessionId,
    /** Back to the one they were last in, the default. */
    showDefault: () => setSessionId(''),
  }
}

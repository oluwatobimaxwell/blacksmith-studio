import { AGENT_SESSION_KIND, useProjectSessions } from '@/api/hooks/project-sessions'
import type { ChatSource } from '../utils/chat-source'
import { useNewStudioChat } from './use-new-studio-chat'

/** The code chat the studio shows, named in its path, among the person's chats with the agent; with none named, a
 *  new one. One named that the list is still being read for, as a chat just handed work is, waits for it; one the list
 *  does not have once read is gone. */
export function usePanelSession(projectId: string, source: ChatSource) {
  const history = useProjectSessions(projectId, AGENT_SESSION_KIND)
  const fresh = useNewStudioChat(projectId, source, history.sessions)
  const named = history.sessions.find((each) => each.id === source.sessionId)
  const session = source.sessionId ? (named ?? null) : fresh
  return {
    session,
    sessionId: source.sessionId || null,
    title: session?.title || 'New chat',
    sessions: history.sessions,
    isLoadingHistory: history.isLoading,
    /** The chat the path names is not one of theirs, or was deleted. */
    isGone: !!source.sessionId && !named && !history.isLoading && !history.isFetching,
    show: source.show,
    /** A new chat. */
    showNew: () => source.show(''),
  }
}

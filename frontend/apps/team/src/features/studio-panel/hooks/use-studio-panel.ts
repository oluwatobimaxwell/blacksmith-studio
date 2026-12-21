import { useDeleteProjectSession } from '@/api/hooks/project-sessions'
import { useLiveHandOver } from '@/api/ws-v2'
import { AGENT_SESSION_KIND, sessionSubject, useChatModals } from '@/features/agent-worker'
import type { ChatSource } from '../utils/chat-source'
import type { AgentWorkerConfig } from '@/features/agent-worker'
import { useOpenNamedChat } from './use-open-named-chat'
import { usePanelDelete } from './use-panel-delete'
import { usePanelSession } from './use-panel-session'
import { usePanelView } from './use-panel-view'

/**
 * The agent's panel: open or closed as last left; the person's chat with the agent, the one they were last in, which
 * follows them from page to page and is turned to by itself when work is handed to a new one; its history and its
 * branch's changes, each in a modal kept in the URL; and starting a chat or deleting one. A link naming one of its chats opens it.
 * A page that names the chat itself, as the studio does in its path, passes where it keeps it.
 */
export function useStudioPanel(projectId: string, config: AgentWorkerConfig, source: ChatSource) {
  const view = usePanelView()
  useOpenNamedChat(view)
  const shown = usePanelSession(projectId, source)
  const modals = useChatModals()
  const select = (id: string) => {
    shown.show(id)
    // Only when open: closing writes the address too, and would undo a move to the chat's own path.
    if (modals.isHistoryOpen) modals.closeHistory()
  }
  useLiveHandOver(projectId, { kind: AGENT_SESSION_KIND }, (event) => {
    if (source.isShown === false) return
    if (event.session_id) shown.show(event.session_id)
    view.open()
  })
  return {
    config,
    ...view,
    /** The chat the agent shows, once it is known. */
    subject: shown.session ? sessionSubject(projectId, shown.session) : null,
    session: shown.session,
    sessionId: shown.sessionId,
    title: shown.title,
    sessions: shown.sessions,
    isLoadingHistory: shown.isLoadingHistory,
    isGone: shown.isGone,
    ...modals,
    select,
    /** A new chat, made on its first message. */
    startNew: shown.showNew,
    ...usePanelDelete(useDeleteProjectSession(), shown.sessionId, shown.showNew),
  }
}

export type StudioPanelState = ReturnType<typeof useStudioPanel>

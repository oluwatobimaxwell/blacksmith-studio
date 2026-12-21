import { useMemo } from 'react'
import type { AgentWorkerState } from '@/features/agent-worker'
import { useAppAgent } from '../../apps/hooks/use-app-agent'
import { useCodeComments } from '../../code/hooks/use-code-comments'
import { useCodeSearchHotkey } from '../../code/hooks/use-code-search-hotkey'
import { useDesignNotesToChat } from '../../design/hooks/use-design-notes-to-chat'
import { useDragToChat } from '../../composer/hooks/use-drag-to-chat'
import { useQuickActionsRequest } from '../../composer/hooks/use-quick-actions-request'
import { useCodeReview } from '../../review/hooks/use-code-review'
import { useStudioPage } from './use-studio-page'
import { useStudioSide } from './use-studio-side'

/** What a studio has around its agent, a ticket's or a chat with no ticket alike: the tab open beside the chat, what
 *  is shown beside it, the code review, lines and design notes passed to the chat, the agent as app tabs see it,
 *  dragging onto the chat, and the code
 *  search shortcut. The chat is always on screen beside the rest, so bringing it into view only matters on a phone. */
export function useStudioWorkspace(worker: AgentWorkerState) {
  const { page, openCode, openCodeSearch } = useStudioPage(worker.target)
  const { composer } = worker
  const side = useStudioSide(worker.target, page !== null || worker.panel.selection !== null)
  const panel = useMemo(() => ({ ...worker.panel, showChat: side.showChat }), [worker.panel, side.showChat])
  const { teammate } = worker.cast
  const comments = useCodeComments({ composer, panel, teammate })
  const notesToChat = useDesignNotesToChat({ composer, panel, teammate })
  const appAgent = useAppAgent(worker, side.showChat)
  // On the Code tab its explorer answers the shortcut itself.
  useCodeSearchHotkey(openCodeSearch, page !== 'code')
  return {
    page,
    openCode,
    side,
    review: useCodeReview(worker.target),
    comments,
    notesToChat,
    appAgent,
    bringOutChat: useDragToChat(panel, comments !== null, notesToChat !== null),
    actionsRequest: useQuickActionsRequest(panel.showChat, composer.sendCommand),
  }
}

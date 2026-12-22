import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useTicketChat } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { ticketStudioHref } from '@/features/studio-panel'
import { studioPageOf } from '@/features/studio/screen/utils/studio-pages'
import { openTab, openTabHolding } from '@/features/studio/screen/utils/tab-moves'
import { useBuildPath } from '@/router/use-build-path'
import { useStudioGo } from '@/stores'

/** Where the ticket in the address has its work, once that is known: the reader's chat that worked it last, gone to
 *  on the tab the address names, or on the ticket in its Tickets tab when it names none; or, worked in none of theirs
 *  yet, a new chat with the ticket waiting in its composer, whose address this gives. Null until then, and while going
 *  to the chat. */
export function useTicketStudioHref() {
  const { projectId = '', taskId = '', view } = useParams<{ projectId: string; taskId: string; view?: string }>()
  const p = useBuildPath()
  const go = useStudioGo()
  const chat = useTicketChat(projectId, taskId, AGENT_SESSION_KIND)
  const sessionId = chat.session?.id

  useEffect(() => {
    if (!sessionId) return
    const page = studioPageOf(view)
    go(
      sessionId,
      (shown) => (page ? openTab(shown, page) : openTabHolding(shown, 'tickets', 'ticket', taskId, { ticket: taskId })),
      { replace: true },
    )
  }, [sessionId, view, taskId, go])

  if (chat.isLoading || sessionId) return null
  return ticketStudioHref(p, taskId)
}

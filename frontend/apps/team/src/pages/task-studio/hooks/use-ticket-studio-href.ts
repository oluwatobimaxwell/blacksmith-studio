import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useTicketChat } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { ticketStudioHref } from '@/features/studio-panel'
import { studioPageOf } from '@/features/studio/screen/utils/studio-pages'
import { openTab } from '@/features/studio/screen/utils/tab-moves'
import { useBuildPath } from '@/router/use-build-path'
import { useStudioGo } from '@/stores'

/** Where the ticket in the address has its work, once that is known: the chat that worked it, gone to on the tab the
 *  address names; or, worked nowhere yet, the studio with the ticket waiting in its composer, whose address this
 *  gives. Null until then, and while going to the chat. */
export function useTicketStudioHref() {
  const { projectId = '', taskId = '', view } = useParams<{ projectId: string; taskId: string; view?: string }>()
  const p = useBuildPath()
  const go = useStudioGo()
  const chat = useTicketChat(projectId, taskId, AGENT_SESSION_KIND)
  const sessionId = chat.session?.id

  useEffect(() => {
    if (!sessionId) return
    const page = studioPageOf(view)
    go(sessionId, page ? (shown) => openTab(shown, page) : undefined, { replace: true })
  }, [sessionId, view, go])

  if (chat.isLoading || sessionId) return null
  return ticketStudioHref(p, taskId)
}

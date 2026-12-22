import { redirect, type LoaderFunctionArgs } from 'react-router-dom'
import { projectSessionsWorkedOnListOptions, queryClient } from '@blacksmith/api'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { ticketStudioHref } from '@/features/studio-panel'
import { studioPageOf } from '@/features/studio/screen/utils/studio-pages'
import { openTab } from '@/features/studio/screen/utils/tab-moves'
import { buildPath, Path } from '@/router/paths'
import { studioActions } from '@/stores'

/** A ticket's address, settled before anything is drawn so the page it is left from stays until the chat shows: the
 *  reader's chat that worked it last, on the tab the address names, or on the ticket in its Tickets tab when it names
 *  none; or, worked in none of theirs, a new chat with the ticket waiting in its composer. */
export async function ticketChatLoader({ params }: LoaderFunctionArgs) {
  const { workspaceId = '', projectId = '', taskId = '', view } = params
  const options = projectSessionsWorkedOnListOptions({
    query: { project: projectId, task: taskId, kind: AGENT_SESSION_KIND },
  })
  const chats = await queryClient.fetchQuery(options).catch(() => [])
  const sessionId = chats[0]?.id
  if (!sessionId) return redirect(ticketStudioHref(buildPath(Path.ProjectStudio, { workspaceId, projectId }), taskId))
  const page = studioPageOf(view)
  studioActions.move(sessionId, (shown) => openTab(shown, page ?? 'tickets', page ? {} : { ticket: taskId }))
  return redirect(buildPath(Path.ProjectStudioChat, { workspaceId, projectId, sessionId }))
}

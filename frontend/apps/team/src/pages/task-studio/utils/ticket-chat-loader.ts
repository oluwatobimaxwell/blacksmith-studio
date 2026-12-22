import { redirect, type LoaderFunctionArgs } from 'react-router-dom'
import { projectSessionsWorkedOnListOptions, queryClient, tasksRetrieveOptions } from '@blacksmith/api'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { ticketStudioHref } from '@/features/studio-panel'
import { studioPageOf } from '@/features/studio/screen/utils/studio-pages'
import { openTab } from '@/features/studio/screen/utils/tab-moves'
import { buildPath, Path } from '@/router/paths'
import { changesNothing, studioActions } from '@/stores'
import { routeErrorOf } from './route-error-of'

/** A ticket's address, settled before anything is drawn so the page it is left from stays until the chat shows: the
 *  reader's chat that worked it last, on the tab the address names, or on the ticket in its Tickets tab when it names
 *  none, the full width with the chat folded away unless the chat already had it open; or, worked in none of theirs, a new chat with the ticket waiting in its composer, once the ticket is known to be
 *  there for them. */
export async function ticketChatLoader({ params }: LoaderFunctionArgs) {
  const { workspaceId = '', projectId = '', taskId = '', view } = params
  const options = projectSessionsWorkedOnListOptions({
    query: { project: projectId, task: taskId, kind: AGENT_SESSION_KIND },
  })
  // A failed lookup is not an empty one: it goes to the route's error screen, whose reload asks again.
  const chats = await queryClient.fetchQuery(options)
  const sessionId = chats[0]?.id
  if (!sessionId) {
    // No chat having worked it says nothing of the ticket: one gone, or not theirs, is said here, not left as a blank chat.
    await queryClient.fetchQuery(tasksRetrieveOptions({ path: { id: taskId } })).catch((error) => {
      throw routeErrorOf(error)
    })
    return redirect(ticketStudioHref(buildPath(Path.ProjectStudio, { workspaceId, projectId }), taskId))
  }
  const page = studioPageOf(view)
  studioActions.move(sessionId, (shown) => {
    const { side: _side, step: _step, ...place } = openTab(shown, page ?? 'tickets', page ? {} : { ticket: taskId })
    return changesNothing(shown, place) ? {} : { ...place, side: 'full', step: '' }
  })
  return redirect(buildPath(Path.ProjectStudioChat, { workspaceId, projectId, sessionId }))
}

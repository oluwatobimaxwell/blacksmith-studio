import { SprintStatusEnum } from '@blacksmith/api'
import { useLiveSprintsList } from '@/api/ws-v2'
import { useSprintsSidebar } from '@/pages/sprints'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { placeLink } from '@blacksmith/common/place'
import { useChatTickets } from './use-chat-tickets'
import { useOpenTicket } from './use-open-ticket'
import { useStudioWorkPlace } from './use-studio-work-place'
import { useTicketsTab } from './use-tickets-tab'
import { workPageAt } from '../utils/work-page-at'
import { workPageOn } from '../utils/work-page-on'
import { subjectId, type StudioSubject } from '../../screen/utils/studio-subject'

/** A chat's Tickets tab: the project's work, open where the tab was left (to start, the board on a Flow project, else
 *  the running sprint, else every sprint), its sidebar, the tickets a code chat works, and the ticket open whole over
 *  them. A plain chat works no tickets of its own, so its tab is the project's work alone. */
export function useStudioWork(projectId: string, target: StudioSubject) {
  const chatId = subjectId(target)
  const sessionId = target.kind === 'session' ? target.sessionId : ''
  const p = useBuildPath()
  const running = useLiveSprintsList({ projectId, status: SprintStatusEnum.ACTIVE })
  const first = running.data?.results[0]
  const isFlow = useCurrentProject().project?.is_flow === true
  const board = p.build(Path.FlowBoard)
  const start = isFlow ? board : first ? p.build(Path.SprintDetail, { sprintId: first.id }) : p.build(Path.Sprints)
  const place = useStudioWorkPlace(chatId, start)
  const { tab, setTab } = useTicketsTab(chatId)
  const isChat = !!sessionId && tab === 'chat'
  // While this chat's tickets show, no page of the work is the one open.
  const sidebar = useSprintsSidebar(isChat ? { ...place, pathname: '' } : place)
  return {
    place,
    page: workPageOn(workPageAt(place.pathname), isFlow),
    isFlow,
    sidebar,
    /** The board in the sidebar on a Flow project, open while no ticket list of the chat's shows. */
    board: { to: placeLink(place, board), isActive: !isChat },
    isChat,
    /** Shows the tickets this chat works; none for a plain chat, which works none. */
    showChat: sessionId ? () => setTab('chat') : null,
    showWork: () => setTab('open'),
    chat: useChatTickets(projectId, sessionId),
    ticket: useOpenTicket(chatId),
  }
}

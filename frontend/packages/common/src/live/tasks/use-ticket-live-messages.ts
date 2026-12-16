import { ChannelKind, EventType, useWebsocket } from '../../realtime'
import type { TicketLiveEvent } from './types'

/** The ticket's latest word, alone or in its sprint's list, among the project's other changes. */
const HISTORY = 200

/** What the project's channel has said about its tickets lately, for reading one ticket's latest word from. */
export function useTicketLiveMessages(projectId: string) {
  return useWebsocket<TicketLiveEvent, never>(ChannelKind.Project, projectId, EventType.TaskLive, { limit: HISTORY })
    .messages
}

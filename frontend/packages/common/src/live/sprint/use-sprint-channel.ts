import { ChannelKind, EventType, useWebsocket } from '../../realtime'
import type { SprintLiveEvent } from './types'

/** Every sprint change sends three messages; this holds dozens of changes across the project's sprints. */
const HISTORY = 200

/** The project's sprint messages, newest last. */
export function useSprintChannel(projectId: string) {
  return useWebsocket<SprintLiveEvent, never>(ChannelKind.Project, projectId, EventType.Sprint, { limit: HISTORY })
    .messages
}

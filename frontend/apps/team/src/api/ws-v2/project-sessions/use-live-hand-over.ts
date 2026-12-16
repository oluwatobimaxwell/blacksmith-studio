import { useMe } from '@blacksmith/common/hooks'
import { ChannelKind, EventType, useChannelEvent, type ChannelWhere } from '@blacksmith/common/realtime'

export interface HandedOver {
  /** The new Claude Code chat, when the work went to one; none when it went to a ticket's own studio chat. */
  session_id?: string
}

/** Calls `onHandedOver` each time a teammate's plain chat hands work on to Claude Code on the project, as the person's
 *  own channel tells it: to a new chat of a kind, or to a ticket's own studio chat, as `where` narrows it. */
export function useLiveHandOver(projectId: string, where: ChannelWhere, onHandedOver: (event: HandedOver) => void) {
  const { data: me } = useMe()
  useChannelEvent<HandedOver>(ChannelKind.User, projectId ? (me?.id ?? '') : '', EventType.ProjectSession, {
    where: { action: 'handed_over', project_id: projectId, ...where },
    onMessage: onHandedOver,
  })
}

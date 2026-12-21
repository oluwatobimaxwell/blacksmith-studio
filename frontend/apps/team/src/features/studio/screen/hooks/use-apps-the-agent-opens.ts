import { useMemo } from 'react'
import { ChannelKind, EventType, useChannelEvent } from '@blacksmith/common/realtime'
import type { ChatEvent } from '@/api/ws-v2'
import { changeAppTabView } from '../../apps/utils/app-tab-view'
import type { OutsidePage } from '../utils/studio-pages'
import { subjectId, type StudioSubject } from '../utils/studio-subject'

/** A Studio app's tab opened beside the chat each time its agent opens one, as it happens, on the route the agent names
 *  if it names one: none on a page opened later. Only a code chat has an agent that opens one. */
export function useAppsTheAgentOpens(subject: StudioSubject, open: (page: OutsidePage) => void) {
  const sessionId = subject.kind === 'session' ? subject.sessionId : ''
  const projectId = subject.kind === 'session' ? subject.projectId : ''
  const where = useMemo(() => ({ session_id: sessionId, action: 'open_app' }), [sessionId])
  useChannelEvent<ChatEvent<'open_app'>>(ChannelKind.Project, projectId, EventType.TaskLive, {
    onMessage: (event) => {
      if (event.route) changeAppTabView(subjectId(subject), event.app, { route: event.route })
      open(event.app as OutsidePage)
    },
    where,
  })
}

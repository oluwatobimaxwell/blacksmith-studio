import { useEffect, useRef, useState } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { ChannelKind, EventType, useChannelEvent } from '@blacksmith/common/realtime'
import type { AgentActivity } from '@blacksmith/whiteboard'
import {
  activityAfter,
  AGENT_BOARD_ACTION,
  AGENT_QUIET_MS,
  type AgentBoardMessage,
  turnActivity,
} from '../utils/agent-on-board'

/** The agent at work on this board: for the whole of a turn asked from inside it (`working`), and as the server says
 *  it starts each write and where it lands, gone once it has been quiet a moment; `waiting` while the turn has not
 *  started. */
export function useAgentOnBoard(doc: ProjectDocument, working: boolean, waiting: boolean): AgentActivity | null {
  const [activity, setActivity] = useState<AgentActivity | null>(null)
  const quiet = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(quiet.current), [])

  useChannelEvent<AgentBoardMessage>(ChannelKind.Project, doc.project ?? '', EventType.Document, {
    where: { document_id: doc.id, action: AGENT_BOARD_ACTION },
    onMessage: (message) => {
      setActivity((was) => activityAfter(was, message))
      clearTimeout(quiet.current)
      quiet.current = setTimeout(() => setActivity(null), AGENT_QUIET_MS)
    },
  })
  return activity ?? turnActivity(working, waiting)
}

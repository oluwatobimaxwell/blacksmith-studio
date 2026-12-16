import { useState } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { ChannelKind, EventType, useChannelEvent } from '@blacksmith/common/realtime'
import { AGENT_TURN_ACTION, type AgentTurn } from '../utils/agent-turn'

/** Whether the agent is at work on something asked from inside this artifact, from the moment it is taken up until
 *  its turn ends, and whether it is still waiting to start: as the artifact was loaded, then as the server says. */
export function useAgentTurn(doc: ProjectDocument): AgentTurn {
  const [heard, setHeard] = useState<AgentTurn | null>(null)
  useChannelEvent<AgentTurn>(ChannelKind.Project, doc.project ?? '', EventType.Document, {
    where: { document_id: doc.id, action: AGENT_TURN_ACTION },
    onMessage: ({ working, waiting }) => setHeard({ working, waiting }),
  })
  return heard ?? { working: doc.agent_working, waiting: doc.agent_waiting }
}

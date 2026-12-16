import { useCommentEvents } from '../live'
import { AgentReplyingRow } from './agent-replying-row'

interface LiveAgentReplyingProps {
  projectId: string
  subjectId: string
}

/** Shows the agent replying on this thread, for as long as the latest comment event says so. */
export function LiveAgentReplying({ projectId, subjectId }: LiveAgentReplyingProps) {
  const { lastMessage } = useCommentEvents(projectId)
  const event = lastMessage?.data
  if (event?.action !== 'agent_typing_started' || event.subject_id !== subjectId) return null
  return <AgentReplyingRow agent={event.agent} />
}

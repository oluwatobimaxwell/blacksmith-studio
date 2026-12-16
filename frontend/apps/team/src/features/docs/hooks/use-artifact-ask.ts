import type { ProjectDocument } from '@blacksmith/api'
import { parseApiError } from '@blacksmith/api'
import { ChannelKind, EventType, useChannelEvent } from '@blacksmith/common/realtime'
import { useToast } from '@blacksmith/ui-kit'
import { useAskInArtifact } from '@/api/hooks/project-sessions'
import { AGENT_FAILED_ACTION, type AgentFailedMessage } from '../utils/agent-failed'

/** Asking the agent for a change, or to answer a comment, from inside the artifact: done there, never shown in a chat.
 *  Whether it was taken up, and a turn that failed, are told on the artifact. */
export function useArtifactAsk(doc: ProjectDocument | undefined) {
  const toast = useToast()
  const { ask } = useAskInArtifact()
  useChannelEvent<AgentFailedMessage>(ChannelKind.Project, doc?.project ?? '', EventType.Document, {
    where: { document_id: doc?.id ?? '', action: AGENT_FAILED_ACTION },
    onMessage: ({ reason }) => toast({ intent: 'danger', title: 'The agent stopped', description: reason }),
  })
  if (!doc) return undefined
  return (request: string) =>
    ask(doc.id, request, {
      onSuccess: () => toast({ intent: 'success', title: 'The agent is on it' }),
      onError: (error) =>
        toast({ intent: 'danger', title: 'The agent could not take this', description: parseApiError(error).message }),
    })
}

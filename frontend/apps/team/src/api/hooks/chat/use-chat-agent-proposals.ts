import { useApiMutation, useApiQuery, type AgentProposal } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatAgentProposalEndpoints } from './chat-agent-proposal-endpoints'

/** The same empty list on every render, so what is worked out from it is not worked out again. */
const NONE: AgentProposal[] = []

/** The chat's proposals, newest first, for the first paint; the project's channel sends each change after. */
export function useChatAgentProposals(target: ChatTarget) {
  const api = chatAgentProposalEndpoints(target)
  return useApiQuery({ queryKey: api.listKey, queryFn: ({ signal }) => api.list(signal) }).data ?? NONE
}

/** Confirming makes every change; declining tells the agent nothing was changed. */
export function useAnswerAgentProposal(target: ChatTarget) {
  const api = chatAgentProposalEndpoints(target)
  return useApiMutation({
    mutationFn: ({ proposalId, isConfirmed }: { proposalId: string; isConfirmed: boolean }) =>
      isConfirmed ? api.confirm(proposalId) : api.decline(proposalId),
    invalidateKeys: [[...api.listKey]],
  })
}

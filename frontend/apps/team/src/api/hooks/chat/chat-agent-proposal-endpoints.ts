import {
  projectSessionsAgentProposalsConfirmCreate,
  projectSessionsAgentProposalsDeclineCreate,
  projectSessionsAgentProposalsList,
  projectSessionsAgentProposalsListQueryKey,
  tasksAgentProposalsConfirmCreate,
  tasksAgentProposalsDeclineCreate,
  tasksAgentProposalsList,
  tasksAgentProposalsListQueryKey,
  type AgentProposal,
} from '@blacksmith/api'
import type { ChatTarget } from './chat-target'

const sure = { throwOnError: true } as const

/** The changes a ticket's or a chat's agent proposed: the one place that chooses the ticket's endpoints or the
 *  session's. */
export interface ChatAgentProposalEndpoints {
  listKey: readonly unknown[]
  list: (signal?: AbortSignal) => Promise<AgentProposal[]>
  confirm: (proposalId: string) => Promise<AgentProposal>
  decline: (proposalId: string) => Promise<AgentProposal>
}

export function chatAgentProposalEndpoints(target: ChatTarget): ChatAgentProposalEndpoints {
  if (target.kind === 'task') {
    const path = { id: target.taskId }
    return {
      listKey: tasksAgentProposalsListQueryKey({ path }),
      list: async (signal) => (await tasksAgentProposalsList({ path, signal, ...sure })).data,
      confirm: async (proposalId) =>
        (
          await tasksAgentProposalsConfirmCreate({
            path: { ...path, proposal_id: proposalId },
            ...sure,
          })
        ).data,
      decline: async (proposalId) =>
        (
          await tasksAgentProposalsDeclineCreate({
            path: { ...path, proposal_id: proposalId },
            ...sure,
          })
        ).data,
    }
  }
  const path = { id: target.sessionId }
  return {
    listKey: projectSessionsAgentProposalsListQueryKey({ path }),
    list: async (signal) => (await projectSessionsAgentProposalsList({ path, signal, ...sure })).data,
    confirm: async (proposalId) =>
      (
        await projectSessionsAgentProposalsConfirmCreate({
          path: { ...path, proposal_id: proposalId },
          ...sure,
        })
      ).data,
    decline: async (proposalId) =>
      (
        await projectSessionsAgentProposalsDeclineCreate({
          path: { ...path, proposal_id: proposalId },
          ...sure,
        })
      ).data,
  }
}

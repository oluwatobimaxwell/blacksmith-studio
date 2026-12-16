import { useContext } from 'react'
import { AgentProposalCard } from './agent-proposal-card'
import { AgentProposalsContext } from './agent-proposals-context'

/** A change the agent proposed, where in its turn it proposed it; nothing where the chat around it does not keep
 *  proposals, or before the proposal is read. */
export function ProposalInTurn({ proposalId }: { proposalId: string }) {
  const proposal = useContext(AgentProposalsContext)?.byId.get(proposalId)
  return proposal ? <AgentProposalCard proposal={proposal} /> : null
}

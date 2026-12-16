import type { AgentProposal } from '@blacksmith/api'
import type { BadgeIntent } from '@blacksmith/ui-kit'

/** How a proposal stands, as its card's badge says it. */
export function agentProposalBadge(proposal: AgentProposal): { label: string; intent: BadgeIntent } {
  switch (proposal.state) {
    case 'waiting':
      return { label: 'Waiting on you', intent: 'primary' }
    case 'applied':
      return { label: 'Done', intent: 'success' }
    case 'failed':
      return { label: 'Failed', intent: 'danger' }
    case 'declined':
      return { label: 'Declined', intent: 'neutral' }
    default:
      return { label: 'Not made', intent: 'neutral' }
  }
}

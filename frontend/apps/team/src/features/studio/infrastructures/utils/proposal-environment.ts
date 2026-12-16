import type { AgentProposal } from '@blacksmith/api'

/** The environment a proposal changes, by id, where one of its changes names it; empty for one that names it by
 *  name alone, such as adding one. */
export function proposalEnvironment(proposal: AgentProposal): string {
  const named = proposal.changes.find((change) => typeof change.environment === 'string' && change.environment)
  return named ? String(named.environment) : ''
}

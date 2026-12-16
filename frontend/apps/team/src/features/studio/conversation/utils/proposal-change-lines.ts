import type { AgentProposal } from '@blacksmith/api'

/** Each change a proposal makes, as one line of words. */
export function proposalChangeLines(proposal: AgentProposal): string[] {
  return proposal.changes.map((change) => String(change.summary ?? change.kind ?? ''))
}

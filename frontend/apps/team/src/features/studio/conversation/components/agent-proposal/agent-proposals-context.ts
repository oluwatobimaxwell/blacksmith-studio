import { createContext, useContext } from 'react'
import type { StudioAgentProposals } from '../../hooks/use-studio-agent-proposals'

/** The changes the agent proposed, for the cards that show them. */
export const AgentProposalsContext = createContext<StudioAgentProposals | null>(null)

export function useAgentProposals(): StudioAgentProposals {
  const proposals = useContext(AgentProposalsContext)
  if (!proposals) throw new Error('useAgentProposals needs the studio chat above it')
  return proposals
}

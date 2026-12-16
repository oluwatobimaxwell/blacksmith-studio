/** The document event saying the agent has taken up, or finished, something asked from inside the artifact. */
export const AGENT_TURN_ACTION = 'agent_turn'

/** Where the agent's turn on an artifact stands: at work on it, and if so still waiting to start. */
export interface AgentTurn {
  working: boolean
  waiting: boolean
}

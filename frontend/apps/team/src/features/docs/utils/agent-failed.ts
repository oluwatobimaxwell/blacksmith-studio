/** What the server says on an artifact's channel when the agent stopped before finishing what was asked in it. */
export const AGENT_FAILED_ACTION = 'agent_failed'

export interface AgentFailedMessage {
  reason: string
}

import type { AgentActivity } from '@blacksmith/whiteboard'
import { AGENT_AT_WORK } from '../../../../utils/agent-at-work'

/** The document event saying the agent is at work on a board, as the server sends it. */
export const AGENT_BOARD_ACTION = 'agent_board'

/** How long the board still shows the agent after its last word, so its board has time to arrive and a run of writes
 *  reads as one piece of work. */
export const AGENT_QUIET_MS = 6000

export interface AgentBoardMessage {
  claim: AgentActivity['claim']
}

/** The agent's activity after a message: its newest claim, or the one it had while the message names none. */
export function activityAfter(was: AgentActivity | null, message: AgentBoardMessage): AgentActivity {
  return { ...AGENT_AT_WORK, claim: message.claim ?? was?.claim ?? null }
}

/** The agent as it works through a turn before or between its writes: there, with no area claimed yet. */
export function turnActivity(working: boolean, waiting: boolean): AgentActivity | null {
  return working ? { ...AGENT_AT_WORK, claim: null, waiting } : null
}

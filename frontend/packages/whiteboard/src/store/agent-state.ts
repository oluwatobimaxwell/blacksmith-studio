import type { AgentActivity, AgentMark } from '../agent/agent-activity'
import type { BoardDocument } from '../model/board-document'
import type { Point } from '../model/geometry'

/** What the board shows of an agent at work: who it is and the area it claimed, where its cursor is, what it added or
 *  changed, whether the view follows it, and the line said when it is done. */
export interface AgentState {
  agent: AgentActivity | null
  agentCursor: Point | null
  /** How many writes the agent has made: none yet means its cursor still says it is working. */
  agentWriteCount: number
  marks: Record<string, AgentMark>
  following: boolean
  agentToast: string | null
}

export interface AgentActions {
  /** The agent claims an area: it shows at once, and the view follows it. */
  agentStarts: (activity: AgentActivity) => void
  /** The agent's name or claim changes while it works: the claim shown, and followed, is the new one. */
  agentClaims: (activity: AgentActivity) => void
  /** A board the agent wrote arrives: taken in as one step, a gesture in hand kept on top of it, what it added or
   *  changed marked, the cursor moved to the last of them. */
  agentWrites: (board: BoardDocument) => void
  /** The agent is done: its claim and cursor go, and a line says how much it touched. */
  agentEnds: () => void
  stopFollowing: () => void
  /** The closing line has been read: it goes, with the marks. */
  clearAgentToast: () => void
}

export const NO_AGENT: AgentState = {
  agent: null,
  agentCursor: null,
  agentWriteCount: 0,
  marks: {},
  following: false,
  agentToast: null,
}

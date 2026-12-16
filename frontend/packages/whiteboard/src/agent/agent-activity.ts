import type { Rect } from '../model/geometry'

/** An agent at work on the board: its name, its mark as it shows while working, and the area it claimed before working
 *  anything out. */
export interface AgentActivity {
  name: string
  avatar?: string
  claim: Rect | null
  /** Its turn is taken up but not started yet, no machine free for it. */
  waiting?: boolean
}

/** How an element was last touched by the agent, and at which of its writes, for it to stand out for a moment. */
export interface AgentMark {
  kind: 'added' | 'changed'
  write: number
}

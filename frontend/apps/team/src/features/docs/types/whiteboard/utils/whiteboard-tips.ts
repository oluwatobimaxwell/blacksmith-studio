import type { ComponentType } from 'react'
import { ArchitectureExample } from '../components/tips/architecture-example'
import { FlowExample } from '../components/tips/flow-example'
import { RetroExample } from '../components/tips/retro-example'
import { TimelineExample } from '../components/tips/timeline-example'

/** A tip an empty board opens with: a small example played in turn, and what to ask the agent for one like it. */
export interface WhiteboardTip {
  /** Finishes "Ask the agent to". */
  tip: string
  request: string
  Example: ComponentType
}

export const WHITEBOARD_TIPS: readonly WhiteboardTip[] = [
  {
    tip: 'set up a retro',
    request: 'Set up a retro on this board: went well, to improve, and actions.',
    Example: RetroExample,
  },
  {
    tip: 'draw a project timeline',
    request: "Draw the project's timeline on this board, phase by phase.",
    Example: TimelineExample,
  },
  { tip: 'draw a flowchart', request: 'Draw a flowchart of the main flow on this board.', Example: FlowExample },
  {
    tip: 'map the architecture',
    request: "Draw the project's architecture on this board.",
    Example: ArchitectureExample,
  },
]

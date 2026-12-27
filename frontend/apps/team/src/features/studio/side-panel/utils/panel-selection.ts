import type { SubAgentItem, ToolStep } from '../../conversation/utils/timeline-types'

/** What was clicked in the conversation, for the panel to show. */
export type PanelSelection =
  | {
      type: 'work'
      id: string
      steps: ToolStep[]
      /** Still going: its newest step is happening now. */
      isLive?: boolean
      /** Its run is still going, whether or not this is the work it is on now. */
      isRunLive?: boolean
      startedAt?: string | null
    }
  /** One changed file, opened from the work it was part of; `back` returns there. */
  | { type: 'edit'; id: string; step: ToolStep; isRunLive?: boolean; back?: PanelSelection }
  /** One command and what it wrote, opened from the work it was part of; `back` returns there. */
  | { type: 'command'; id: string; step: ToolStep; isRunning: boolean; isRunLive?: boolean; back?: PanelSelection }
  /** A stage agent's part, its whole transcript: what Flow asked it, and every turn it took. */
  | { type: 'sub-agent'; id: string; item: SubAgentItem }

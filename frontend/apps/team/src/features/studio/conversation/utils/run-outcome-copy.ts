import { Check, CircleAlert, Square, type LucideIcon } from 'lucide-react'
import type { RunNoteTone } from './run-note-tones'

export interface RunOutcomeCopy {
  /** How it ended, in a word, for whoever cannot see the mark. */
  label: string
  /** Said when the run left no message of its own. */
  said: string
  icon: LucideIcon
  tone: RunNoteTone
}

const OUTCOMES: Record<string, RunOutcomeCopy> = {
  failed: { label: 'Failed', said: 'This turn did not finish.', icon: CircleAlert, tone: 'danger' },
  cancelled: { label: 'Stopped', said: 'Stopped before it finished.', icon: Square, tone: 'neutral' },
  no_change: { label: 'No change', said: 'Nothing needed changing.', icon: Check, tone: 'neutral' },
}

/** How a turn that ended short shows in the chat, by how it ended. */
export function runOutcomeCopy(state: string): RunOutcomeCopy {
  return OUTCOMES[state] ?? { label: 'Ended', said: 'This turn ended early.', icon: CircleAlert, tone: 'neutral' }
}

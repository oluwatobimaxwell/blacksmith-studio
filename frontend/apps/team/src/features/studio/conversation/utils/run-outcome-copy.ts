import { Check, CircleAlert, RotateCw, Square, type LucideIcon } from 'lucide-react'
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

/** A turn that ended short that a later run carried on: quiet, since the work goes on below it. */
const CARRIED_ON: RunOutcomeCopy = {
  label: 'Picked up',
  said: 'The session stopped, and a new one picked up.',
  icon: RotateCw,
  tone: 'neutral',
}

/** How a turn that ended short shows in the chat, by how it ended; quiet when a later run carried it on. */
export function runOutcomeCopy(state: string, isCarriedOn: boolean): RunOutcomeCopy {
  if (isCarriedOn) return CARRIED_ON
  return OUTCOMES[state] ?? { label: 'Ended', said: 'This turn ended early.', icon: CircleAlert, tone: 'neutral' }
}

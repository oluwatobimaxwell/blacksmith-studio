import { LiveDot } from '@blacksmith/ui-kit'
import { Clock, Container } from 'lucide-react'
import type { ActiveRun } from '../queries/tasks'

/**
 * The mark that carries the state.
 *
 * Working is the green pulsing dot — the app's word for "this is
 * happening right now", the same as a review being read. Starting up
 * gets the container it is waiting on, and queued gets the clock,
 * borrowed from the review drawer so the two panels read as one
 * vocabulary rather than two.
 */
export function RunStateIcon({ run }: { run: ActiveRun }) {
  if (run.state !== 'running') return <Clock size={12} aria-hidden />
  if (run.sandboxState !== 'ready') return <Container size={12} aria-hidden />
  return <LiveDot intent="working" />
}

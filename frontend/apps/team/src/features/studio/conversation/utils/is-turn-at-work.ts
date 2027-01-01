import type { TurnItem } from './timeline-types'

/** Whether a turn is the one the teammate is at now: the latest, and not yet settled. */
export function isTurnAtWork(turn: TurnItem): boolean {
  return turn.isLatest && turn.status !== 'idle'
}

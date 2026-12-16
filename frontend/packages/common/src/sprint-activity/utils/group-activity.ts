import type { ActivityEventLike } from './describe-activity'
import { isStoppedRun, readCleared, readStatus } from './activity-payload'

export interface GroupableEvent extends ActivityEventLike {
  id: string
  created_at: string
  actor?: { id: string; name: string } | null
}

export interface ActivityGroup<T extends GroupableEvent> {
  /** The newest event in the group: its time and actor head the line. */
  latest: T
  /** Newest first, `latest` included. */
  events: T[]
}

export const ACTIVITY_GROUP_WINDOW_MS = 10 * 60 * 1000

/** Two events share a line only when they would say the same thing:
 *  a pick-up never merges with a drop, nor a move to Done with a move
 *  to Blocked. */
function sameLineKey(event: GroupableEvent): string {
  const actor = event.actor?.id ?? event.actor?.name ?? ''
  const variant =
    event.action === 'task_assigned'
      ? String(readCleared(event.payload))
      : event.action === 'task_status_changed'
        ? (readStatus(event.payload) ?? '')
        : event.action === 'task_run_finished'
          ? String(isStoppedRun(event.payload))
          : ''
  return `${actor}|${event.action}|${variant}`
}

/**
 * Folds runs of the same actor doing the same thing into one group.
 *
 * Events come newest first. A group takes the next event while it has
 * the same key and falls within `windowMs` of the group's newest event,
 * so a burst collapses but the same action an hour later stays its own
 * line.
 */
export function groupActivity<T extends GroupableEvent>(
  events: T[],
  windowMs: number = ACTIVITY_GROUP_WINDOW_MS,
): ActivityGroup<T>[] {
  const groups: ActivityGroup<T>[] = []
  let currentKey: string | null = null

  for (const event of events) {
    const key = sameLineKey(event)
    const current = groups[groups.length - 1]
    const isClose =
      current !== undefined && Date.parse(current.latest.created_at) - Date.parse(event.created_at) <= windowMs

    if (current && key === currentKey && isClose) {
      current.events.push(event)
    } else {
      groups.push({ latest: event, events: [event] })
      currentKey = key
    }
  }
  return groups
}

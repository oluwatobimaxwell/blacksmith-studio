import pluralize from 'pluralize'
import { countOf, isStoppedRun, readCleared, readStatus, statusLabel, toSprintPhrase } from './activity-payload'

/** The fields this reads off a `TaskActivityEvent`. Structural rather
 *  than the generated type itself so the function stays testable with
 *  a two-field literal, but every field name and type matches the
 *  generated shape, so callers pass the API row with no cast. */
export interface ActivityEventLike {
  action: string
  payload?: unknown
  /** Null on sprint-level rows — lifecycle and membership events are
   *  about the sprint, not a ticket. */
  task_code?: string | null
}

/**
 * Turns an audit row into a sentence, minus the actor's name.
 *
 * The stored `action` values are the vocabulary of the state machine —
 * `task_status_changed`, `tasks_drafted`, `em_note_set`. A feed that
 * printed them raw would be a database table on a page. These are the
 * same events said the way a teammate would say them.
 *
 * `task_status_changed` reads its `to` payload so the line names the
 * destination: "moved REV-002 to Blocked" carries the fact, where
 * "changed status" carries none of it. The destination's label comes
 * from `TASK_STATUS_META`, the same table the board columns and status
 * badges read, so a new status can never be spelled two ways.
 */
export function describeActivityEvent(event: ActivityEventLike): string {
  const subject = event.task_code ?? 'a task'
  const to = readStatus(event.payload)

  switch (event.action) {
    case 'sprint_planned':
      return 'planned this sprint'
    case 'sprint_started':
      return 'started the sprint'
    case 'sprint_completed':
      return 'completed the sprint'
    case 'sprint_archived':
      return 'archived the sprint'
    case 'sprint_reopened':
      return 'reopened the sprint'
    case 'sprint_updated':
      return 'updated the sprint'
    case 'sprint_committed':
      return 'committed the sprint'
    case 'sprint_accepted':
      return 'accepted the sprint'
    case 'sprint_changes_requested':
      return 'asked for changes to the sprint'
    case 'member_added':
      return 'joined the sprint'
    case 'member_removed':
      return 'left the sprint'
    case 'tasks_drafted':
      return `drafted ${pluralize('task', countOf(event.payload), true)}`
    case 'tasks_created':
      return `planned ${pluralize('task', countOf(event.payload), true)}`
    case 'task_created':
      return `added ${subject}`
    case 'task_enriched':
      return `wrote up ${subject}`
    case 'task_enrichment_failed':
      return `could not write up ${subject}`
    case 'task_assigned':
      // `payload.cleared` is what separates an assignment from an
      // un-assignment. Without it this rendered someone dropping a
      // task as "picked up REV-003" — backwards. The task page's own
      // feed reads the same flag; these two describers are the only
      // consumers of this enum, so they have to agree on it.
      return readCleared(event.payload) ? `unassigned ${subject}` : `picked up ${subject}`
    case 'task_status_changed':
      return to ? `moved ${subject} to ${statusLabel(to)}` : `moved ${subject}`
    case 'task_carried_over':
      return `moved ${subject} ${toSprintPhrase(event.payload)}`
    case 'task_archived':
      return `set ${subject} aside`
    case 'task_restored':
      return `brought ${subject} back`
    case 'task_deleted':
      return `removed ${subject}`
    case 'task_updated':
      return `edited ${subject}`
    case 'task_run_started':
      return `started a run on ${subject}`
    case 'task_run_finished':
      return isStoppedRun(event.payload) ? `stopped the run on ${subject}` : `finished the run on ${subject}`
    case 'em_note_set':
      return 'left a note on this sprint'
    case 'focus_set':
      return 'set the sprint focus'
    case 'brief_set':
      return 'wrote the sprint brief'
    default:
      return event.action.replace(/_/g, ' ')
  }
}

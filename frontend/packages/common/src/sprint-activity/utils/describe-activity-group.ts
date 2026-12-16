import pluralize from 'pluralize'
import { describeActivityEvent } from './describe-activity'
import { countOf, isStoppedRun, readCleared, readStatus, statusLabel, toSprintPhrase } from './activity-payload'
import type { ActivityGroup, GroupableEvent } from './group-activity'

type TaskPhrase = (tasks: string, event: GroupableEvent) => string

/** The plural line for a task-level action, given "3 tasks". */
const TASK_PHRASES: Record<string, TaskPhrase> = {
  task_created: (tasks) => `added ${tasks}`,
  task_enriched: (tasks) => `wrote up ${tasks}`,
  task_enrichment_failed: (tasks) => `could not write up ${tasks}`,
  task_assigned: (tasks, event) => (readCleared(event.payload) ? `unassigned ${tasks}` : `picked up ${tasks}`),
  task_status_changed: (tasks, event) => {
    const to = readStatus(event.payload)
    return to ? `moved ${tasks} to ${statusLabel(to)}` : `moved ${tasks}`
  },
  task_carried_over: (tasks, event) => `moved ${tasks} ${toSprintPhrase(event.payload)}`,
  task_archived: (tasks) => `set ${tasks} aside`,
  task_restored: (tasks) => `brought ${tasks} back`,
  task_deleted: (tasks) => `removed ${tasks}`,
  task_updated: (tasks) => `edited ${tasks}`,
}

function describeRuns(group: ActivityGroup<GroupableEvent>, codes: Set<string>): string {
  const { latest, events } = group
  const verb = latest.action === 'task_run_started' ? 'started' : isStoppedRun(latest.payload) ? 'stopped' : 'finished'
  if (codes.size === 1) {
    return `${verb} ${pluralize('run', events.length, true)} on ${[...codes][0]}`
  }
  return `${verb} ${pluralize('task run', events.length, true)}`
}

/**
 * One line for a group from `groupActivity`, minus the actor's name.
 *
 * Runs count runs ("started 3 task runs"). Task actions count distinct
 * tasks, so three edits to one ticket read as that one edit. Batch
 * events add their counts. Anything else says its newest event.
 */
export function describeActivityGroup(group: ActivityGroup<GroupableEvent>): string {
  const { latest, events } = group
  if (events.length === 1) return describeActivityEvent(latest)

  const codes = new Set(events.map((event) => event.task_code).filter((code): code is string => !!code))

  if (latest.action === 'task_run_started' || latest.action === 'task_run_finished') {
    return describeRuns(group, codes)
  }
  if (latest.action === 'tasks_drafted' || latest.action === 'tasks_created') {
    const total = events.reduce((sum, event) => sum + countOf(event.payload), 0)
    const verb = latest.action === 'tasks_drafted' ? 'drafted' : 'planned'
    return `${verb} ${pluralize('task', total, true)}`
  }
  const phrase = TASK_PHRASES[latest.action]
  if (phrase && codes.size > 1) return phrase(pluralize('task', codes.size, true), latest)
  return describeActivityEvent(latest)
}

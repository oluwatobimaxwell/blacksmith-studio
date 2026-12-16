import { createTracker, type SharedAnalyticsEvents } from '@blacksmith/common/measurement'

/**
 * This app's events: the shared set, and the ones only this app has.
 * Adding an event is adding a key here; `track` picks up the name and the
 * payload type on its own.
 */
export interface AnalyticsEvents extends SharedAnalyticsEvents {
  /** An agent put on a task to write it, or taken back off. Separate
   *  from `task_assigned`, which is about who owns the ticket. */
  task_teammate_assigned: { task: string; assigned: boolean }
  /** A teammate was put to work on a ticket. */
  task_run_started: { task: string }
  /** A run somebody took away mid-flight, container and all. */
  task_run_stopped: { task: string }
}

export const { track, tracked } = createTracker<AnalyticsEvents>()

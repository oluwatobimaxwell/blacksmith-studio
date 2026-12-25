import type { FlowTicketMove } from '@blacksmith/api'
import type { SprintLiveEvent } from '../types'
import { liveLifecycle } from './live-lifecycle'

type LifecycleEvent = Extract<SprintLiveEvent, { action: 'flow_step' | 'flow_action' }>

/** Tickets' moves as fetched, each action run in them as it stands now on the live channel. A move made since the
 *  fetch is not here: it comes with the next fetch. */
export function liveMoves(fetched: readonly FlowTicketMove[], events: readonly LifecycleEvent[]): FlowTicketMove[] {
  const live = new Map(
    liveLifecycle(
      fetched.flatMap((move) => move.runs),
      events,
    ).map((run) => [run.id, run]),
  )
  return fetched.map((move) => ({ ...move, runs: move.runs.map((run) => live.get(run.id) ?? run) }))
}

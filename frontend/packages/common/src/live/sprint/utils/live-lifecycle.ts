import type { FlowActionRun } from '@blacksmith/api'
import { FlowActionRunStatusEnum } from '@blacksmith/api'
import type { SprintLiveEvent } from '../types'

type LifecycleEvent = Extract<SprintLiveEvent, { action: 'flow_step' | 'flow_action' }>

/** How far a run has got: a run is only ever moved forward, so an event that arrives late never undoes a newer one. */
const PROGRESS: Record<FlowActionRunStatusEnum, number> = {
  [FlowActionRunStatusEnum.QUEUED]: 0,
  [FlowActionRunStatusEnum.RUNNING]: 1,
  [FlowActionRunStatusEnum.DONE]: 2,
  [FlowActionRunStatusEnum.FAILED]: 2,
  [FlowActionRunStatusEnum.NOT_BUILT]: 2,
}

/** A ticket's runs, as fetched and then as sent live, oldest first. Of two copies of one run the one further on wins,
 *  and a chat link the fetch gave is kept: the live channel never carries one. */
export function liveLifecycle(fetched: readonly FlowActionRun[], events: readonly LifecycleEvent[]): FlowActionRun[] {
  const runs = new Map(fetched.map((run) => [run.id, run]))
  const take = (run: FlowActionRun) => {
    const held = runs.get(run.id)
    if (held && PROGRESS[held.status] > PROGRESS[run.status]) return
    runs.set(run.id, { ...run, chat_id: run.chat_id ?? held?.chat_id ?? null })
  }
  for (const event of events) {
    if (event.action === 'flow_step') event.runs.forEach(take)
    else take(event.run)
  }
  return [...runs.values()].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
}

import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '../../realtime'
import type { FlowLifecycleEvent } from './types'

/** The steps and runs held for a board: enough for every ticket on it to show what is running. */
const HISTORY = 100
const STEPS = { action: 'flow_step' } as const
const RUNS = { action: 'flow_action' } as const

/** The project's Flow lifecycle messages only, its steps and its runs: the channel's other messages never reach the
 *  reader, so what it draws from these redraws only as a ticket moves or an action runs. */
export function useFlowLifecycleChannel(projectId: string): FlowLifecycleEvent[] {
  const steps = useWebsocket<FlowLifecycleEvent, never>(ChannelKind.Project, projectId, EventType.Sprint, {
    limit: HISTORY,
    where: STEPS,
  }).messages
  const runs = useWebsocket<FlowLifecycleEvent, never>(ChannelKind.Project, projectId, EventType.Sprint, {
    limit: HISTORY,
    where: RUNS,
  }).messages
  return useMemo(() => [...steps, ...runs].flatMap((message) => (message.data ? [message.data] : [])), [steps, runs])
}

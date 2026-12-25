import { FlowMomentEnum } from '@blacksmith/api'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'
import type { FlowLifecycleEvent } from './types'

type FlowStep = Extract<FlowLifecycleEvent, { action: 'flow_step' }>

const ENTERED = { action: 'flow_step', moment: FlowMomentEnum.ENTERED } as const

/** Hands each ticket's move on the project's channel to `onMove` as it happens: only moves made while the reader is
 *  open, never the channel's history, and each once, as it enters its new stage. */
export function useFlowMovesLive(projectId: string, onMove: (step: FlowStep) => void) {
  useChannelEvent<FlowStep>(ChannelKind.Project, projectId, EventType.Sprint, { onMessage: onMove, where: ENTERED })
}

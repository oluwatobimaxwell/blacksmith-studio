import type { SprintLiveEvent } from '../types'

type Of<A extends SprintLiveEvent['action']> = Extract<SprintLiveEvent, { action: A }>

export const isSprints = (data: SprintLiveEvent): data is Of<'sprints'> => data.action === 'sprints'

export const isFlowBoard = (data: SprintLiveEvent): data is Of<'flow_board'> => data.action === 'flow_board'

/** A Flow ticket's lifecycle as it happens: a stage queuing its actions for a move, or one of them starting or
 *  finishing. */
export const isFlowLifecycleOfAny =
  (taskIds: ReadonlySet<string>) =>
  (data: SprintLiveEvent): data is Of<'flow_step'> | Of<'flow_action'> =>
    (data.action === 'flow_step' || data.action === 'flow_action') && taskIds.has(data.task_id)

export const isFlowLifecycleOf = (taskId: string) => isFlowLifecycleOfAny(new Set([taskId]))

export const isFlowDraftOf =
  (taskId: string) =>
  (data: SprintLiveEvent): data is Of<'flow_draft'> =>
    data.action === 'flow_draft' && data.task_id === taskId

export const isPulseOf =
  (sprintId: string) =>
  (data: SprintLiveEvent): data is Of<'pulse'> =>
    data.action === 'pulse' && data.sprint_id === sprintId

export const isSprintFeedOf =
  (sprintId: string) =>
  (data: SprintLiveEvent): data is Of<'activity'> =>
    data.action === 'activity' && data.sprint_id === sprintId

export const isTaskFeedOf =
  (taskId: string) =>
  (data: SprintLiveEvent): data is Of<'activity'> =>
    data.action === 'activity' && data.task_id === taskId && data.task_feed !== null

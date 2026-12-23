import type { SprintLiveEvent } from '../types'

type Of<A extends SprintLiveEvent['action']> = Extract<SprintLiveEvent, { action: A }>

export const isSprints = (data: SprintLiveEvent): data is Of<'sprints'> => data.action === 'sprints'

export const isFlowBoard = (data: SprintLiveEvent): data is Of<'flow_board'> => data.action === 'flow_board'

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

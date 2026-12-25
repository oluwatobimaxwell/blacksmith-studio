import type { FlowActionRun, TaskStatusEnum } from '@blacksmith/api'
import type { FlowLifecycleEvent } from '@blacksmith/common/live'

export const run = (extra: Partial<FlowActionRun> = {}): FlowActionRun =>
  ({
    id: 'r1',
    task_id: 't1',
    stage: 'build',
    from_status: 'specs',
    to_status: 'build',
    status: 'running',
    created_at: '2026-12-25T10:00:00Z',
    ...extra,
  }) as FlowActionRun

export const step = (from: TaskStatusEnum, to: TaskStatusEnum) =>
  ({
    action: 'flow_step',
    task_id: 't1',
    stage: to,
    moment: 'entered',
    from_status: from,
    to_status: to,
    runs: [],
  }) as Extract<FlowLifecycleEvent, { action: 'flow_step' }>

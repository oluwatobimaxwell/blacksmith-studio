import type { FlowBoard, FlowLimit, Task, TaskStatusEnum } from '@blacksmith/api'

export const task = (id: string, status: TaskStatusEnum, extra: Partial<Task> = {}): Task =>
  ({ id, code: id.toUpperCase(), title: `Ticket ${id}`, status, expedite: false, completed_at: null, ...extra }) as Task

export const limit = (extra: Partial<FlowLimit> = {}): FlowLimit => ({
  limit: 4,
  people: 2,
  per_person: 2,
  wanted: 4,
  sandboxes: null,
  fixed: false,
  ...extra,
})

export const board = (extra: Partial<FlowBoard> = {}): FlowBoard => ({
  board_id: 'board',
  done_since: '2026-12-09T00:00:00Z',
  stages: [
    { stage: 'build', count: 0, limit: limit(), full: false },
    { stage: 'done', count: 0, limit: null, full: false },
  ],
  waiting_for_room: [],
  waiting_on: [],
  queued: [],
  ...extra,
})

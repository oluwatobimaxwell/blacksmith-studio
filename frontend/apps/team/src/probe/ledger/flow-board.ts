import type { FlowBoard, FlowLimit, FlowSettings, SwitchPlan, Task, TaskStatusEnum } from '@blacksmith/api'
import { LEDGER_BACKLOG_TICKETS } from './backlog'
import { FLOW_BOARD_ID, onFlow } from './flow-stages'
import { personId } from './people'
import { LEDGER_TICKETS } from './tickets'

export const LEDGER_FLOW_TICKETS: Task[] = [...LEDGER_TICKETS, ...LEDGER_BACKLOG_TICKETS].map(onFlow)

const team = (perPerson: number, extra: Partial<FlowLimit> = {}): FlowLimit => ({
  limit: 5 * perPerson,
  people: 5,
  per_person: perPerson,
  wanted: 5 * perPerson,
  sandboxes: null,
  fixed: false,
  ...extra,
})

const count = (status: TaskStatusEnum) => LEDGER_FLOW_TICKETS.filter((ticket) => ticket.status === status).length
const byNumber = (number: number) => `t-${number}`
const stage = (status: TaskStatusEnum, limit: FlowLimit | null) => ({
  stage: status,
  count: count(status),
  limit,
  full: limit !== null && count(status) >= limit.limit,
})

export const LEDGER_FLOW_BOARD: FlowBoard = {
  board_id: FLOW_BOARD_ID,
  done_since: '2026-11-18T00:00:00Z',
  stages: [
    stage('backlog', null),
    stage('plan', team(1)),
    stage('specs', team(1)),
    stage('build', team(2, { limit: 4, sandboxes: 4 })),
    stage('review', team(1)),
    stage('test', team(2)),
    stage('deploy', team(2, { limit: 3, wanted: 3, fixed: true })),
    stage('done', null),
    stage('maintain', null),
  ],
  waiting_for_room: [byNumber(104)],
  // Its spec approved while Build was full: first in Build's queue.
  queued: [{ task_id: byNumber(104), stage: 'build', place: 1, blocked: false, asked_by_id: null }],
  waiting_on: [
    { task_id: byNumber(113), user_id: personId('amara'), reason: 'accept', since: '2026-12-01T16:10:00Z' },
    { task_id: byNumber(106), user_id: personId('sofia'), reason: 'accept', since: '2026-12-02T08:40:00Z' },
    { task_id: byNumber(105), user_id: personId('ines'), reason: 'qa', since: '2026-12-01T12:00:00Z' },
  ],
}

/** Deploy held to 3 whatever the team, as the board says, and everything up to the merge running by itself. */
export const LEDGER_FLOW_SETTINGS: FlowSettings = {
  plan_limit: null,
  specs_limit: null,
  build_limit: null,
  test_limit: null,
  deploy_limit: 3,
  review_limit: null,
  auto_pull: true,
  advance_on_approval: true,
  automatic_stages: ['plan', 'specs', 'test'],
}

/** What moving Ledger to Flow would change: its two sprints become goals, one running and one planned. */
export const LEDGER_TO_FLOW: SwitchPlan = {
  to: 'flow',
  refusal: '',
  revision: 'probe',
  goals: ['Invoices that pay themselves', 'Get paid faster'],
  sprints_completed: ['Invoices that pay themselves'],
  sprints_archived: ['Get paid faster'],
  sprints_restored: [],
  calls_cancelled: 1,
  tickets: LEDGER_FLOW_BOARD.stages
    .filter((one) => one.count > 0)
    .map((one) => ({ status: one.stage, count: one.count })),
  kept_on_backlog: 0,
  dependencies_dropped: [],
}

/** And back: the tickets return to the sprints their goals came from. */
export const LEDGER_TO_SPRINTS: SwitchPlan = {
  ...LEDGER_TO_FLOW,
  to: 'sprint',
  sprints_completed: [],
  sprints_archived: [],
  sprints_restored: ['Invoices that pay themselves', 'Get paid faster'],
  calls_cancelled: 0,
  tickets: [
    { status: 'todo', count: 10 },
    { status: 'in_progress', count: 2 },
    { status: 'in_review', count: 1 },
  ],
  kept_on_backlog: 1,
}

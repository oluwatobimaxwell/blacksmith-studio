import type { FlowBoard, FlowLimit, FlowSettings, SwitchPlan, Task, TaskStatusEnum } from '@blacksmith/api'
import { LEDGER_BACKLOG_TICKETS } from './backlog'
import { personId } from './people'
import { LEDGER_TICKETS } from './tickets'

/** Ledger's Sprint 7 tickets as they would stand on Flow. */
const STAGES: Record<number, Partial<Task> & { status: TaskStatusEnum }> = {
  101: { status: 'build' },
  102: { status: 'deploy' },
  103: { status: 'build' },
  104: { status: 'specs' },
  105: { status: 'test' },
  106: { status: 'deploy' },
  107: { status: 'build', blocked_reason: 'Waiting on the payment provider to turn on test webhooks.' },
  108: { status: 'done', completed_at: '2026-12-21T15:00:00Z' },
  109: { status: 'done', completed_at: '2026-12-18T11:00:00Z' },
  110: { status: 'test', expedite: true },
  111: { status: 'plan' },
  112: { status: 'specs' },
  113: { status: 'done', completed_at: '2026-12-15T10:00:00Z' },
}

export const LEDGER_FLOW_TICKETS: Task[] = [
  ...LEDGER_TICKETS.flatMap((ticket) => {
    const stage = STAGES[Number(ticket.id.slice(2))]
    return stage ? [{ ...ticket, blocked_reason: '', expedite: false, ...stage }] : []
  }),
  ...LEDGER_BACKLOG_TICKETS.map((ticket) => ({ ...ticket, status: 'backlog' as const })),
]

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
  board_id: 'ledger-flow-board',
  done_since: '2026-12-09T00:00:00Z',
  stages: [
    stage('backlog', null),
    stage('plan', team(1)),
    stage('specs', team(1)),
    stage('build', team(2, { limit: 3, sandboxes: 3 })),
    stage('test', team(2)),
    stage('deploy', team(2, { limit: 3, wanted: 3, fixed: true })),
    stage('done', null),
    stage('maintain', null),
  ],
  waiting_for_room: [byNumber(104)],
  waiting_on: [
    { task_id: byNumber(102), user_id: personId('amara'), reason: 'accept', since: '2026-12-22T09:30:00Z' },
    { task_id: byNumber(106), user_id: personId('amara'), reason: 'accept', since: '2026-12-22T16:10:00Z' },
    { task_id: byNumber(105), user_id: personId('ines'), reason: 'qa', since: '2026-12-21T12:00:00Z' },
  ],
}

/** Deploy held to 3 whatever the team, as the board says. */
export const LEDGER_FLOW_SETTINGS: FlowSettings = {
  plan_limit: null,
  specs_limit: null,
  build_limit: null,
  test_limit: null,
  deploy_limit: 3,
  auto_pull: false,
  advance_on_approval: true,
}

/** What moving Ledger to Flow would change: two sprints become goals, one running and one planned. */
export const LEDGER_TO_FLOW: SwitchPlan = {
  to: 'flow',
  refusal: '',
  revision: 'probe',
  goals: ['Ledger import', 'Monthly close'],
  sprints_completed: ['Ledger import'],
  sprints_archived: ['Monthly close'],
  sprints_restored: [],
  calls_cancelled: 1,
  tickets: [
    { status: 'specs', count: 3 },
    { status: 'plan', count: 1 },
    { status: 'build', count: 2 },
    { status: 'test', count: 1 },
    { status: 'backlog', count: 6 },
  ],
  kept_on_backlog: 0,
  dependencies_dropped: [],
}

/** And back: the tickets return to the sprints their goals came from. */
export const LEDGER_TO_SPRINTS: SwitchPlan = {
  ...LEDGER_TO_FLOW,
  to: 'sprint',
  sprints_completed: [],
  sprints_archived: [],
  sprints_restored: ['Ledger import', 'Monthly close'],
  calls_cancelled: 0,
  tickets: [
    { status: 'todo', count: 10 },
    { status: 'in_progress', count: 2 },
    { status: 'in_review', count: 1 },
  ],
  kept_on_backlog: 1,
}

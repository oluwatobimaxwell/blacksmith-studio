import type { Task, TaskStatusEnum } from '@blacksmith/api'

/** The board a project's tickets sit on while it runs on Flow, in place of a sprint. */
export const FLOW_BOARD_ID = 'ledger-flow-board'

/** Before Build a ticket has no branch yet. */
const BEFORE_BUILD: TaskStatusEnum[] = ['backlog', 'plan', 'specs']

/** Where Sprint 7's tickets stand on Flow, by number, with what a stage adds to one. */
const STAGES: Record<number, Partial<Task> & { status: TaskStatusEnum }> = {
  101: { status: 'build' },
  102: { status: 'review' },
  103: { status: 'build' },
  104: { status: 'specs' },
  105: { status: 'test' },
  106: { status: 'deploy' },
  107: { status: 'build', blocked_reason: 'Waiting on the payment provider to turn on test webhooks.' },
  108: { status: 'done' },
  109: { status: 'done' },
  110: { status: 'build', expedite: true },
  111: { status: 'plan' },
  112: { status: 'specs' },
  113: { status: 'deploy', completed_at: null, pull_request_status: 'open' },
  114: { status: 'done' },
  115: { status: 'done' },
  116: { status: 'maintain' },
}

/** A ticket as it stands on Flow: a Sprint 7 ticket in its stage, any other waiting in the backlog. It is on the
 *  project's board, and has a branch once it is being built. */
export function onFlow(ticket: Task): Task {
  const stage = STAGES[Number(ticket.id.slice(2))] ?? { status: 'backlog' }
  const branch = BEFORE_BUILD.includes(stage.status) ? { github_branch: '', github_branch_url: '' } : {}
  return { ...ticket, sprint: FLOW_BOARD_ID, blocked_reason: '', expedite: false, ...branch, ...stage }
}

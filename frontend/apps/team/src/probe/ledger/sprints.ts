import type { Sprint } from '@blacksmith/api'
import { buildSprint } from '@/__tests__/mocks/fixtures'
import { LEDGER_VELOCITY } from './dashboard'
import { LEDGER } from './ids'
import { LEDGER_SPRINT } from './project'

/** The sprints before the one running, as its velocity tells them, with the same people on each. */
const PAST: Sprint[] = LEDGER_VELOCITY.filter((sprint) => sprint.status === 'completed').map((sprint) =>
  buildSprint({
    id: sprint.sprint_id,
    project: LEDGER.projectId,
    number: sprint.number,
    code: sprint.code,
    name: sprint.name,
    status: 'completed',
    start_date: sprint.start_date,
    end_date: sprint.end_date,
    members: LEDGER_SPRINT.members,
    task_counts: { ...LEDGER_SPRINT.task_counts, total: sprint.planned, completed: sprint.shipped, blocked: 0 },
  } as Partial<Sprint>),
)

/** Ledger's sprints, newest first: the one running, then those it finished. */
export const LEDGER_SPRINTS: Sprint[] = [LEDGER_SPRINT, ...PAST.reverse()]

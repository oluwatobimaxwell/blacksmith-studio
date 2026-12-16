import { http, HttpResponse } from 'msw'
import { LEDGER_VELOCITY } from '../ledger/dashboard'
import { LEDGER_DAILY_UPDATES } from '../ledger/daily-updates'
import { LEDGER_MEMBERS } from '../ledger/members'
import { LEDGER } from '../ledger/ids'
import { LEDGER_PROJECT } from '../ledger/project'
import { onePage } from './page'

const api = (path: string) => `${LEDGER.apiUrl}/api/organizations/:orgId/projects/:projectId${path}`

/** Ledger's sprints as the roster lists them. */
const SPRINTS = LEDGER_VELOCITY.map((sprint) => ({
  id: sprint.sprint_id,
  number: sprint.number,
  name: sprint.name,
  code: sprint.code,
  goal: '',
  status: sprint.status,
  start_date: sprint.start_date,
  end_date: sprint.end_date,
  completed_at: sprint.status === 'completed' ? `${sprint.end_date}T17:00:00Z` : null,
  tasks: sprint.planned,
  tasks_done: sprint.shipped,
  tasks_open: sprint.planned - sprint.shipped,
})).reverse()

/** Ledger as the workspace's managers see it on its roster: its people, its sprints and the agent's daily updates. */
export const ledgerRosterHandlers = [
  http.get(api('/'), () => HttpResponse.json({ ...LEDGER_PROJECT, developer_count: LEDGER_MEMBERS.length })),
  http.get(api('/members/'), () => HttpResponse.json(LEDGER_MEMBERS)),
  http.get(api('/sprints/'), () => HttpResponse.json(onePage(SPRINTS))),
  http.get(api('/daily-summaries/'), () => HttpResponse.json(onePage(LEDGER_DAILY_UPDATES))),
]

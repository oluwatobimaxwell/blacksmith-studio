import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'
import { LEDGER_DRAFT_ROW, LEDGER_DRAFT_SPRINT } from '../ledger/draft-sprint'
import { LEDGER_SPRINT } from '../ledger/project'
import { activeScene } from '../scenes'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** Sprint 7 and what sits around it: Sprint 8 being planned. */
export const ledgerSprintHandlers = [
  http.get(api('/api/sprints/:id/'), () => HttpResponse.json(LEDGER_SPRINT)),
  http.get(api('/api/projects/:projectId/sprint-studio/'), () => HttpResponse.json({ results: [LEDGER_DRAFT_ROW] })),
  http.get(api('/api/sprint-studio/:sprintId/'), () => HttpResponse.json(activeScene()?.draft ?? LEDGER_DRAFT_SPRINT)),
]

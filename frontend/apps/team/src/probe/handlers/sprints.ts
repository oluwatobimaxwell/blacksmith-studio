import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'
import { LEDGER_DRAFT_ROW, LEDGER_DRAFT_SPRINT } from '../ledger/draft-sprint'
import { LEDGER_SPRINT } from '../ledger/project'
import { LEDGER_SPRINTS } from '../ledger/sprints'
import { activeScene } from '../scenes'
import { onePage } from './page'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** Ledger's sprints: every one, Sprint 7 on its own, and Sprint 8 being planned. */
export const ledgerSprintHandlers = [
  http.get(api('/api/sprints/'), ({ request }) => {
    const status = new URL(request.url).searchParams.get('status')
    return HttpResponse.json(onePage(LEDGER_SPRINTS.filter((sprint) => !status || sprint.status === status)))
  }),
  http.get(api('/api/sprints/:id/'), () => HttpResponse.json(LEDGER_SPRINT)),
  http.get(api('/api/projects/:projectId/sprint-studio/'), () => HttpResponse.json({ results: [LEDGER_DRAFT_ROW] })),
  http.get(api('/api/sprint-studio/:sprintId/'), () => HttpResponse.json(activeScene()?.draft ?? LEDGER_DRAFT_SPRINT)),
]

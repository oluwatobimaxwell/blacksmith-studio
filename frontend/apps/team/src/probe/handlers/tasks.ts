import { http, HttpResponse } from 'msw'
import { LEDGER_BACKLOG, LEDGER_BACKLOG_TICKETS } from '../ledger/backlog'
import { LEDGER } from '../ledger/ids'
import { LEDGER_TICKETS } from '../ledger/tickets'
import { ticketPullRequest } from '../ledger/ticket-pull-request'
import { onePage } from './page'
import { LEDGER_SANDBOXES } from '../ledger/sandboxes'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** Tickets by the sprint asked for: the backlog's own, or Sprint 7's; and none with a canvas. */
export const ledgerTaskHandlers = [
  http.get(api('/api/sprints/backlog/'), () => HttpResponse.json(LEDGER_BACKLOG)),
  http.get(api('/api/tasks/'), ({ request }) => {
    const sprintId = new URL(request.url).searchParams.get('sprint_id')
    return HttpResponse.json(onePage(sprintId === LEDGER.backlogId ? LEDGER_BACKLOG_TICKETS : LEDGER_TICKETS))
  }),
  // The workspace's agent computers, as the sidebar's foot and their drawer read them.
  http.get(api('/api/tasks/projects/:projectId/sandboxes'), () => HttpResponse.json(LEDGER_SANDBOXES)),
  http.get(api('/api/tasks/:id/'), ({ params }) => {
    const ticket = [...LEDGER_TICKETS, ...LEDGER_BACKLOG_TICKETS].find((one) => one.id === params.id)
    return ticket ? HttpResponse.json(ticket) : HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
  }),
  http.get(api('/api/tasks/:id/pr/'), ({ params }) => {
    const ticket = LEDGER_TICKETS.find((one) => one.id === params.id)
    const pullRequest = ticket && ticketPullRequest(ticket)
    return pullRequest ? HttpResponse.json(pullRequest) : HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
  }),
  // A ticket's history and comments start empty: the shots show its tests and its chat, not its log.
  http.get(api('/api/tasks/:id/activity/'), () => HttpResponse.json(onePage([]))),
  http.get(api('/api/comments/task/:id/'), () => HttpResponse.json(onePage([]))),
  // No ticket has a canvas: the tests' sample one would sit under every description.
  http.get(api('/api/ai/canvas-attachments/'), ({ request }) =>
    new URL(request.url).searchParams.has('task_id') ? HttpResponse.json(onePage([])) : undefined,
  ),
]

import { http, HttpResponse } from 'msw'
import {
  LEDGER_FLOW_BOARD,
  LEDGER_FLOW_SETTINGS,
  LEDGER_FLOW_TICKETS,
  LEDGER_TO_FLOW,
  LEDGER_TO_SPRINTS,
} from '../ledger/flow-board'
import { LEDGER } from '../ledger/ids'
import { LEDGER_PROJECT } from '../ledger/project'
import { LEDGER_MEMBERS } from '../ledger/members'
import { isOnFlow, switchDelivery } from '../ledger/delivery-mode'
import { FLOW_BOARD_ID } from '../ledger/flow-stages'
import { LEDGER_FLOW_DRAFTS, LEDGER_FLOW_MOVES } from '../ledger/flow-history'
import { sessionTickets } from '../ledger/sessions/ticket-sessions'
import { onePage } from './page'

const api = (path: string) => `${LEDGER.apiUrl}${path}`
const switchPlan = () => (isOnFlow() ? LEDGER_TO_SPRINTS : LEDGER_TO_FLOW)
/** The tickets' own moves, oldest first. */
const movesOf = (ids: string[]) => LEDGER_FLOW_MOVES.filter((move) => ids.includes(move.task_id))

/** While Ledger is on Flow: its board, its tickets by stage and what each stage did for them. In sprints, a project's or
 *  a ticket's answer falls through to the next handler. */
export const ledgerFlowHandlers = [
  http.get(api('/api/projects/:id/'), () =>
    isOnFlow()
      ? HttpResponse.json({ ...LEDGER_PROJECT, is_flow: true, developer_count: LEDGER_MEMBERS.length })
      : undefined,
  ),
  http.get(api('/api/flow/:projectId/'), () => HttpResponse.json(LEDGER_FLOW_BOARD)),
  http.get(api('/api/flow/:projectId/settings/'), () => HttpResponse.json(LEDGER_FLOW_SETTINGS)),
  http.patch(api('/api/flow/:projectId/settings/'), async ({ request }) =>
    HttpResponse.json({ ...LEDGER_FLOW_SETTINGS, ...((await request.json()) as object) }),
  ),
  http.get(api('/api/flow/:projectId/switch/'), () => HttpResponse.json(switchPlan())),
  http.post(api('/api/flow/:projectId/switch/'), () => {
    const plan = switchPlan()
    switchDelivery(plan.to)
    return HttpResponse.json(plan)
  }),
  http.get(api('/api/flow/tickets/:id/drafts/'), ({ params }) =>
    HttpResponse.json(LEDGER_FLOW_DRAFTS[String(params.id)] ?? []),
  ),
  http.get(api('/api/flow/tickets/:id/moves/'), ({ params }) => HttpResponse.json(movesOf([String(params.id)]))),
  http.get(api('/api/flow/tickets/:id/lifecycle/'), ({ params }) =>
    HttpResponse.json(movesOf([String(params.id)]).flatMap((move) => move.runs)),
  ),
  http.get(api('/api/flow/chats/:id/moves/'), ({ params }) =>
    HttpResponse.json(movesOf(sessionTickets(String(params.id)).map((ticket) => ticket.task_id))),
  ),
  // Its sprints ended when it moved to Flow, and its board is not one of them.
  http.get(api('/api/sprints/'), ({ request }) =>
    isOnFlow() && new URL(request.url).searchParams.get('status') === 'active'
      ? HttpResponse.json(onePage([]))
      : undefined,
  ),
  http.get(api('/api/sprints/:id/'), ({ params }) =>
    params.id === FLOW_BOARD_ID ? HttpResponse.json({ detail: 'Not found.' }, { status: 404 }) : undefined,
  ),
  http.get(api('/api/tasks/'), () => (isOnFlow() ? HttpResponse.json(onePage(LEDGER_FLOW_TICKETS)) : undefined)),
  http.get(api('/api/tasks/:id/'), ({ params }) => {
    const ticket = isOnFlow() && LEDGER_FLOW_TICKETS.find((one) => one.id === params.id)
    return ticket ? HttpResponse.json(ticket) : undefined
  }),
]

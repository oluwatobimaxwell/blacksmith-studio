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
import { probeParams } from '../probe-params'
import { onePage } from './page'

const api = (path: string) => `${LEDGER.apiUrl}${path}`
const isFlow = () => probeParams().isFlow
const switchPlan = () => HttpResponse.json(isFlow() ? LEDGER_TO_SPRINTS : LEDGER_TO_FLOW)

/** With `flow=1` in the address: Ledger on Flow, its board and its tickets by stage. Without it each answer falls
 *  through to the next handler. */
export const ledgerFlowHandlers = [
  http.get(api('/api/projects/:id/'), () =>
    isFlow()
      ? HttpResponse.json({ ...LEDGER_PROJECT, is_flow: true, developer_count: LEDGER_MEMBERS.length })
      : undefined,
  ),
  http.get(api('/api/flow/:projectId/'), () => HttpResponse.json(LEDGER_FLOW_BOARD)),
  http.get(api('/api/flow/:projectId/settings/'), () => HttpResponse.json(LEDGER_FLOW_SETTINGS)),
  http.patch(api('/api/flow/:projectId/settings/'), async ({ request }) =>
    HttpResponse.json({ ...LEDGER_FLOW_SETTINGS, ...((await request.json()) as object) }),
  ),
  http.get(api('/api/flow/:projectId/switch/'), switchPlan),
  http.post(api('/api/flow/:projectId/switch/'), switchPlan),
  http.get(api('/api/tasks/'), () => (isFlow() ? HttpResponse.json(onePage(LEDGER_FLOW_TICKETS)) : undefined)),
]

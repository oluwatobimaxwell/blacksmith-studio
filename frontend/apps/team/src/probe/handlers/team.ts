import { http, HttpResponse } from 'msw'
import { TICKET_CHATS } from '../ledger/chats'
import { LEDGER_MEMBERS } from '../ledger/members'
import { LEDGER } from '../ledger/ids'
import { ledgerTeam } from '../ledger/team'
import { LEDGER_TICKETS } from '../ledger/tickets'
import { probeParams } from '../probe-params'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** Every turn running on a ticket now: who is on it, for whom, and since when. */
function activeRuns() {
  const runs = Object.entries(TICKET_CHATS).flatMap(([taskId, chat]) => {
    const ticket = LEDGER_TICKETS.find((each) => each.id === taskId)
    return chat.runs
      .filter((run) => run.state === 'running')
      .map((run) => ({
        run_id: run.id,
        task_id: taskId,
        sprint_id: ticket?.sprint ?? '',
        task_code: ticket?.code ?? '',
        task_title: ticket?.title ?? '',
        agent_slug: run.agent_slug,
        kind: run.kind,
        state: 'running',
        owner_id: chat.state.owner?.id ?? null,
        owner_name: chat.state.owner?.name ?? '',
        sandbox_state: 'ready',
        conversation_id: null,
        since: Date.parse(run.started_at ?? run.created_at) / 1000,
      }))
  })
  return { project_id: LEDGER.projectId, at: '2026-12-02T09:30:00Z', runs }
}

/** Ledger's people and AI teammates, its members, and which of them is working on a ticket right now. */
export const ledgerTeamHandlers = [
  http.get(api('/api/ai/teammates/'), () => HttpResponse.json(ledgerTeam(probeParams().viewer))),
  http.get(api('/api/tasks/projects/:projectId/active-runs'), () => HttpResponse.json(activeRuns())),
  http.get(api('/api/projects/:projectId/members/'), () => HttpResponse.json(LEDGER_MEMBERS)),
]

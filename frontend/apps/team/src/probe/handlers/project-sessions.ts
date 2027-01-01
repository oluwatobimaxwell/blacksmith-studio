import type { AgentProposal, BranchSync } from '@blacksmith/api'
import { delay, http, HttpResponse } from 'msw'
import { DISPUTE_DESK_CODEBASE, LEDGER_CODEBASES } from '../ledger/codebases'
import { LEDGER } from '../ledger/ids'
import { CODEBASE_CHATS, CODEBASE_SESSIONS } from '../ledger/sessions/codebase'
import { DEVOPS_CHATS, DEVOPS_COMMANDS, DEVOPS_SESSIONS } from '../ledger/sessions/devops'
import { SECURITY_CHATS, SECURITY_SESSION } from '../ledger/sessions/security'
import { PREVIEW_FIX_CHATS, PREVIEW_FIX_PROPOSALS, PREVIEW_FIX_SESSION } from '../ledger/sessions/preview-fix'
import { APP_WORK_CHATS, APP_WORK_SESSION } from '../ledger/sessions/app-work'
import {
  sessionTickets,
  sessionsWorking,
  TICKET_CHAT_SESSIONS,
  TICKET_SESSION_CHATS,
  WEBHOOKS_SESSION_ID,
} from '../ledger/sessions/ticket-sessions'
import { webhooksProposals } from '../ledger/chats/webhooks'
import { SESSION_USAGE } from '../ledger/session-usage'
import { activeScene, atStoryEnd } from '../scenes'
import { chatEndpoints } from './chat-endpoints'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

export const ALL_SESSIONS = [
  ...TICKET_CHAT_SESSIONS,
  ...CODEBASE_SESSIONS,
  PREVIEW_FIX_SESSION,
  APP_WORK_SESSION,
  SECURITY_SESSION,
  ...DEVOPS_SESSIONS,
]
/** Every session, the scene's in place of the same one, while a scene plays. */
const sessions = () => ALL_SESSIONS.map((each) => activeScene()?.sessions?.find((own) => own.id === each.id) ?? each)
export const CHATS = {
  ...CODEBASE_CHATS,
  ...PREVIEW_FIX_CHATS,
  ...APP_WORK_CHATS,
  ...TICKET_SESSION_CHATS,
  ...DEVOPS_CHATS,
  ...SECURITY_CHATS,
}
const PROPOSALS: Record<string, AgentProposal[]> = {
  [PREVIEW_FIX_SESSION.id]: PREVIEW_FIX_PROPOSALS,
  [WEBHOOKS_SESSION_ID]: webhooksProposals(WEBHOOKS_SESSION_ID),
}
const chatOf = (id: string) => activeScene()?.chats?.[id] ?? CHATS[id]

/** The person's own chats with the agent. The studio has no current one, so each shot names its chat in the address. */
export const ledgerProjectSessionHandlers = [
  http.get(api('/api/project-sessions/current/'), () => HttpResponse.json({ detail: 'Not found.' }, { status: 404 })),
  http.get(api('/api/project-sessions/'), ({ request }) => {
    const kind = new URL(request.url).searchParams.get('kind')
    return HttpResponse.json(kind ? sessions().filter((each) => each.kind === kind) : sessions())
  }),
  http.get(api('/api/project-sessions/worked-on/'), ({ request }) => {
    const ids = sessionsWorking(new URL(request.url).searchParams.get('task') ?? '')
    return HttpResponse.json(sessions().filter((each) => ids.includes(each.id)))
  }),
  http.get(api('/api/project-sessions/:id/'), ({ params }) => {
    const found = sessions().find((each) => each.id === params.id)
    return found ? HttpResponse.json(found) : HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
  }),
  // Answering a question is taken after a moment, as the server takes it; its step never reaches the probe's chat.
  http.post(api('/api/project-sessions/:id/questions/:questionId/answer/'), async () => {
    await delay(700)
    return new HttpResponse(null, { status: 204 })
  }),
  http.get(api('/api/project-sessions/:id/server-commands/'), ({ params }) =>
    HttpResponse.json(DEVOPS_COMMANDS[String(params.id)] ?? []),
  ),
  http.get(api('/api/project-sessions/:id/agent-proposals/'), ({ params }) =>
    HttpResponse.json(atStoryEnd(PROPOSALS[String(params.id)] ?? [])),
  ),
  http.get(api('/api/project-sessions/:id/tickets/'), ({ params }) =>
    HttpResponse.json(sessionTickets(String(params.id))),
  ),
  http.get(api('/api/project-sessions/:id/codebases/'), ({ params }) =>
    HttpResponse.json(
      params.id === APP_WORK_SESSION.id ? [...LEDGER_CODEBASES, DISPUTE_DESK_CODEBASE] : LEDGER_CODEBASES,
    ),
  ),
  http.get(api('/api/project-sessions/:id/usage/'), () => HttpResponse.json(SESSION_USAGE)),
  http.get(api('/api/project-sessions/:id/branch/sync/'), ({ params }) => {
    const branch = sessions().find((each) => each.id === params.id)?.branch ?? ''
    return HttpResponse.json({
      task_id: null,
      session_id: String(params.id),
      sandbox_id: null,
      branch,
      state: null,
      checked_at: null,
      error: '',
    } satisfies BranchSync)
  }),
  ...chatEndpoints('/api/project-sessions/:id', chatOf),
]

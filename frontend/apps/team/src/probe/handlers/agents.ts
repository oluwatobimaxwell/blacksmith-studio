import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'
import { LEDGER_AGENTS, agentByRole, agentBySlug } from '../ledger/agents'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

const notFound = () => HttpResponse.json({ detail: 'Not found.' }, { status: 404 })

/** All eleven AI teammates, with their real portraits. */
export const ledgerAgentHandlers = [
  http.get(api('/api/ai/agents/'), () => HttpResponse.json(LEDGER_AGENTS)),
  http.get(api('/api/ai/agents/by-role/:role/'), ({ params }) => {
    const found = agentByRole(String(params.role))
    return found ? HttpResponse.json(found) : notFound()
  }),
  http.get(api('/api/ai/agents/:slug/'), ({ params }) => {
    const found = agentBySlug(String(params.slug))
    return found ? HttpResponse.json(found) : notFound()
  }),
]

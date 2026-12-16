import { http } from 'msw'
import { LEDGER } from '../ledger/ids'

/** Teammate portraits where the backend serves them, answered from the copies in the probe's public folder. */
export const ledgerPortraitHandlers = [
  http.get(`${LEDGER.apiUrl}/static/agents/512/:file`, ({ params }) => fetch(`/probe-agents/${String(params.file)}`)),
]

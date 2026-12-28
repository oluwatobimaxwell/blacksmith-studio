import { http, HttpResponse } from 'msw'
import { LEDGER_APPS, LEDGER_PROJECT_APPS } from '../ledger/apps'
import { LEDGER } from '../ledger/ids'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** The apps Ledger's workspace added, and that this server runs uploaded apps. */
export const ledgerAppHandlers = [
  http.get(api('/api/organizations/:orgId/apps/hosting/'), () => HttpResponse.json({ available: true, reason: '' })),
  http.get(api('/api/organizations/:orgId/apps/builds/'), () => HttpResponse.json([])),
  http.get(api('/api/projects/:projectId/apps/'), () => HttpResponse.json(LEDGER_PROJECT_APPS)),
  http.get(api('/api/organizations/:orgId/apps/'), () => HttpResponse.json(LEDGER_APPS)),
]

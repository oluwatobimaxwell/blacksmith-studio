import { http, HttpResponse } from 'msw'
import { CONNECTOR_CATALOGUE, LEDGER_CONNECTORS, LEDGER_PROJECT_CONNECTORS } from '../ledger/connectors'
import { LEDGER } from '../ledger/ids'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** The services Ledger's workspace connects its agents to, and which of them its project has on. */
export const ledgerConnectorHandlers = [
  http.get(api('/api/organizations/:orgId/connectors/catalogue/'), () => HttpResponse.json(CONNECTOR_CATALOGUE)),
  http.get(api('/api/organizations/:orgId/connectors/'), () => HttpResponse.json(LEDGER_CONNECTORS)),
  http.get(api('/api/projects/:projectId/connectors/'), () => HttpResponse.json(LEDGER_PROJECT_CONNECTORS)),
]

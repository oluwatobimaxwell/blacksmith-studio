import { http, HttpResponse } from 'msw'
import { ledgerDashboard } from '../ledger/dashboard'
import { LEDGER } from '../ledger/ids'

/** Ledger's delivery figures over whichever window the page asks for. */
export const ledgerDashboardHandlers = [
  http.get(`${LEDGER.apiUrl}/api/projects/:id/dashboard/`, ({ request }) => {
    const query = new URL(request.url).searchParams
    return HttpResponse.json(
      ledgerDashboard(query.get('date_from') ?? '2026-11-02', query.get('date_to') ?? '2026-12-02'),
    )
  }),
]

import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'
import { ledgerMe } from '../ledger/people'
import { probeParams } from '../probe-params'

/** Whoever the probe is signed in as, a member of Ledger's team workspace; no one, under `who=nobody`. */
export const ledgerAuthHandlers = [
  http.get(`${LEDGER.apiUrl}/api/auth/me/`, () =>
    probeParams().isSignedOut
      ? HttpResponse.json({ detail: 'Not signed in.' }, { status: 401 })
      : HttpResponse.json(ledgerMe(probeParams().viewer, LEDGER.workspaceId)),
  ),
]

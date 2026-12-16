import { http, HttpResponse } from 'msw'
import { LEDGER_ARTIFACTS } from '../ledger/artifacts'
import { LEDGER } from '../ledger/ids'
import { INVOICE_PAGE_HTML, INVOICE_PAGE_URL } from '../ledger/invoice-page'
import { threadsOn } from '../ledger/payments-comments'
import { artifactsWrittenIn } from '../ledger/sessions/ticket-sessions'
import { atStoryEnd } from '../scenes'
import { onePage } from './page'

const api = (path: string) => `${LEDGER.apiUrl}/api/projects/documents${path}`

/** Ledger's artifacts: all of them, those a chat's agent wrote, each one, the comments on each, and the page's HTML. */
export const ledgerArtifactHandlers = [
  http.get(api('/library/'), () => HttpResponse.json({ documents: LEDGER_ARTIFACTS })),
  http.get(api('/'), ({ request }) => {
    const sessionId = new URL(request.url).searchParams.get('session_id')
    return HttpResponse.json(onePage(sessionId ? atStoryEnd(artifactsWrittenIn(sessionId)) : LEDGER_ARTIFACTS))
  }),
  http.get(api('/:id/'), ({ params }) => {
    const found = LEDGER_ARTIFACTS.find((each) => each.id === params.id)
    return found ? HttpResponse.json(found) : HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
  }),
  http.patch(api('/:id/'), async ({ params, request }) => {
    const found = LEDGER_ARTIFACTS.find((each) => each.id === params.id)
    return found
      ? HttpResponse.json({ ...found, ...((await request.json()) as object) })
      : HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
  }),
  http.get(api('/:id/threads/'), ({ params }) => HttpResponse.json(threadsOn(String(params.id)))),
  http.get(INVOICE_PAGE_URL, () => HttpResponse.text(INVOICE_PAGE_HTML, { headers: { 'Content-Type': 'text/html' } })),
  http.post(api('/:id/mark-read/'), ({ params }) =>
    HttpResponse.json(LEDGER_ARTIFACTS.find((each) => each.id === params.id)),
  ),
]

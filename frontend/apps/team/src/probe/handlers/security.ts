import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'
import { LEDGER_FINDINGS, LEDGER_MUTED, LEDGER_SECURITY } from '../ledger/security'
import { activeScene } from '../scenes'

const api = (path: string) => `${LEDGER.apiUrl}/api/projects/:projectId/security${path}`

/** The Security center now: the scene's, while one plays a scan, else Ledger's last one. */
const security = () => activeScene()?.security ?? { overview: LEDGER_SECURITY, open: LEDGER_FINDINGS }
const findings = (status: string | null): unknown[] =>
  status === 'muted' ? LEDGER_MUTED : status === 'fixed' ? [] : security().open

/** Ledger's Security center: its last scan, what it found by status, and how it scans. */
export const ledgerSecurityHandlers = [
  http.get(api('/'), () => HttpResponse.json(security().overview)),
  http.get(api('/findings/'), ({ request }) =>
    HttpResponse.json(findings(new URL(request.url).searchParams.get('status'))),
  ),
  http.get(api('/scans/'), () => HttpResponse.json(LEDGER_SECURITY.latest_scan ? [LEDGER_SECURITY.latest_scan] : [])),
  http.get(api('/settings/'), () => HttpResponse.json(LEDGER_SECURITY.settings)),
]

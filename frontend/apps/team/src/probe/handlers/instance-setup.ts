import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'
import {
  LEDGER_INSTANCE_CHECKS,
  LEDGER_SETUP_STATE,
  LEDGER_SETUP_VALUES,
  LEDGER_SETUP_WALKTHROUGH,
} from '../ledger/instance-setup'
import { probeParams } from '../probe-params'

const api = (path: string) => `${LEDGER.apiUrl}/api/instance${path}`

/** Ledger's instance, opened at its setup wizard; with the `setup-walk` scene, every step open to look through. */
export const ledgerInstanceSetupHandlers = [
  http.get(api('/setup/'), () =>
    HttpResponse.json(probeParams().scene === 'setup-walk' ? LEDGER_SETUP_WALKTHROUGH : LEDGER_SETUP_STATE),
  ),
  http.get(api('/setup/checks/'), () => HttpResponse.json(LEDGER_INSTANCE_CHECKS)),
  http.get(api('/setup/steps/:step/'), ({ params }) =>
    HttpResponse.json(LEDGER_SETUP_VALUES[String(params.step)] ?? []),
  ),
  http.put(api('/setup/steps/:step/'), () => HttpResponse.json({})),
  http.get(api('/setup/review/'), () =>
    HttpResponse.json({
      ...LEDGER_SETUP_WALKTHROUGH,
      checks: LEDGER_INSTANCE_CHECKS,
      steps: LEDGER_SETUP_VALUES,
      missing_steps: [],
      features_off: [],
      can_finish: true,
    }),
  ),
  http.post(api('/setup/steps/:step/test/'), () => HttpResponse.json({ status: 'passed', finding: '', fix: '' })),
]

import { http, HttpResponse } from 'msw'
import { sceneAnswer } from './scene-answer'
import { LEDGER_ENVIRONMENTS } from '../ledger/environments'
import { PREVIEW_FIX_ENVIRONMENT, PREVIEW_FIX_FAILED } from '../ledger/sessions/preview-fix'
import { LEDGER } from '../ledger/ids'
import { activeScene } from '../scenes'

const api = (path: string) => `${LEDGER.apiUrl}/api/deployments/:projectId${path}`

/** Ledger's environments: where each branch runs and what is live on it, the scene's while one plays; and a branch
 *  deployed from its ticket. */
export const ledgerDeploymentHandlers = [
  http.get(api('/environments/'), () =>
    HttpResponse.json(activeScene()?.deploys?.environments ?? [...LEDGER_ENVIRONMENTS, PREVIEW_FIX_ENVIRONMENT]),
  ),
  // Any other deploy is for Infrastructures' own handler, after this one.
  http.get(api('/deployments/:deploymentId/'), ({ params }) =>
    params.deploymentId === PREVIEW_FIX_FAILED.id ? HttpResponse.json(PREVIEW_FIX_FAILED) : undefined,
  ),
  http.post(api('/branches/deploy/'), async ({ request }) => {
    const { branch } = (await request.json()) as { branch: string }
    const deployment = activeScene()?.onDeployBranch?.(branch)
    return sceneAnswer(deployment)
  }),
]

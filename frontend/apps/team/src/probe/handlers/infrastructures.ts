import { http, HttpResponse } from 'msw'
import { sceneAnswer } from './scene-answer'
import { LEDGER } from '../ledger/ids'
import { activeScene } from '../scenes'
import { LEDGER_RUNTIME, deployFigures, deployHistory } from '../ledger/infrastructure/deploys'
import { finishedLog } from '../ledger/infrastructure/deploy-log'
import { LEDGER_INFRASTRUCTURES, serverReadings } from '../ledger/infrastructure/servers'
import {
  LEDGER_BRANCHES,
  LEDGER_COMPOSE_SERVICES,
  LEDGER_SETUP,
  LEDGER_TARGETS,
} from '../ledger/infrastructure/targets'
import { ledgerResolvedVariables, ledgerVariables } from '../ledger/infrastructure/variables'

const placed = (service: string, machine: string) => ({ service, machine, moving_to: null, error: '', problem: '' })
/** Production's services that keep data, each held to one server with its volume. */
const PLACEMENTS = [placed('db', 'm-prod-3'), placed('redis', 'm-prod-1')]

/** Ledger's environments now: the scene's, while one plays a deploy. */
const targets = () => activeScene()?.deploys?.targets ?? LEDGER_TARGETS
/** The deploys the scene started, newest first. */
const started = () => [...(activeScene()?.deploys?.started ?? [])].reverse()

const api = (path: string) => `${LEDGER.apiUrl}${path}`
const deployments = (path: string) => api(`/api/deployments/:projectId${path}`)

/** Ledger's Infrastructures: its environments as targets, the project's deploy setup, its servers and their readings,
 *  and each environment's variables. */
export const ledgerInfrastructureHandlers = [
  http.get(deployments('/setup/'), () => HttpResponse.json(LEDGER_SETUP)),
  http.get(deployments('/setup/compose-services/'), () => HttpResponse.json(LEDGER_COMPOSE_SERVICES)),
  http.get(deployments('/targets/'), () => HttpResponse.json(targets())),
  http.post(deployments('/targets/:targetId/deploy/'), ({ params }) => {
    const deployment = activeScene()?.onDeploy?.(String(params.targetId))
    return sceneAnswer(deployment)
  }),
  http.get(deployments('/targets/:targetId/metrics/'), ({ request }) =>
    HttpResponse.json(deployFigures(new URL(request.url).searchParams.get('date_to'))),
  ),
  http.get(deployments('/targets/:targetId/variables/'), ({ params }) =>
    HttpResponse.json(ledgerVariables(String(params.targetId))),
  ),
  http.get(deployments('/targets/:targetId/variables/resolved/'), ({ params }) =>
    HttpResponse.json({ variables: ledgerResolvedVariables(String(params.targetId)) }),
  ),
  http.get(deployments('/targets/:targetId/deployments/'), ({ params }) => {
    const target = targets().find((each) => each.id === params.targetId)
    const own = started().filter((each) => each.environment === params.targetId)
    const history = target ? deployHistory(LEDGER_TARGETS.find((each) => each.id === target.id) ?? target) : []
    return HttpResponse.json({ deployments: [...own, ...history], live: target?.live ? [target.live.id] : [] })
  }),
  http.get(deployments('/deployments/:deploymentId/'), ({ params }) => {
    const own = started().find((each) => each.id === params.deploymentId)
    if (own) return HttpResponse.json(own)
    const done = LEDGER_TARGETS.flatMap(deployHistory).find((each) => each.id === params.deploymentId)
    if (!done) return HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
    const log = finishedLog(done)
    return HttpResponse.json({ ...done, log, log_cursor: log.length })
  }),
  http.get(deployments('/deployments/:deploymentId/runtime/'), ({ params, request }) => {
    // A deploy the scene ran started its services fresh, when it finished.
    const own = started().find((each) => each.id === params.deploymentId)
    const fresh = own?.finished_at
    // A feature environment runs one of each service.
    const served = own?.copies_staging_data
      ? LEDGER_RUNTIME.containers.filter(
          (each, index, all) => all.findIndex((other) => other.service === each.service) === index,
        )
      : LEDGER_RUNTIME.containers
    const containers = fresh ? served.map((each) => ({ ...each, started_at: fresh })) : served
    // A read from a cursor gets only what is newer: none, as the logs are all there is.
    const after = Number(new URL(request.url).searchParams.get('after') ?? 0)
    const lines = after >= LEDGER_RUNTIME.cursor ? [] : LEDGER_RUNTIME.lines.slice(after)
    return HttpResponse.json({ ...LEDGER_RUNTIME, containers, lines })
  }),
  http.get(deployments('/environments/:id/placements/'), ({ params }) =>
    HttpResponse.json(params.id === 'env-production' ? PLACEMENTS : []),
  ),
  http.get(deployments('/branches/'), ({ request }) =>
    HttpResponse.json({ branch: new URL(request.url).searchParams.get('branch') ?? '', can_deploy: true }),
  ),
  http.get(api('/api/projects/:id/branches/'), () => HttpResponse.json(LEDGER_BRANCHES)),
  http.get(api('/api/organizations/:orgId/infrastructures/'), () => HttpResponse.json(LEDGER_INFRASTRUCTURES)),
  http.get(api('/api/organizations/:orgId/machines/'), () =>
    HttpResponse.json(LEDGER_INFRASTRUCTURES.flatMap((each) => each.nodes)),
  ),
  http.get(api('/api/organizations/:orgId/machines/:machineId/metrics/'), ({ params, request }) => {
    const span = new URL(request.url).searchParams.get('span') ?? '1h'
    return HttpResponse.json({ span, points: serverReadings(String(params.machineId), span) })
  }),
]

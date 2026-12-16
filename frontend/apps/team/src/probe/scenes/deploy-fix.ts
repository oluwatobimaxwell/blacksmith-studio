import type { Deployment, DeploymentDetail } from '@blacksmith/api'
import { CHART_TURN, DEPLOY_CALL, DEPLOY_FIX_OUTPUTS, DEPLOY_FIX_STEPS } from '../ledger/chats/deploy-fix'
import { overdueViewSpec } from '../ledger/chats/overdue-view'
import { LEDGER_ENVIRONMENTS } from '../ledger/environments'
import { FAILED_DEPLOY, FAILED_ENVIRONMENT } from '../ledger/infrastructure/failed-deploy'
import { LEDGER_TARGETS } from '../ledger/infrastructure/targets'
import { liveTurnScene } from './live-turn'
import { deployMs, playDeploy } from './play-deploy'
import type { DeployState, Scene } from './scene'

const SESSION = 'session-overdue-view'

/** LDG-106's newest deploy has failed, with the Infrastructures tab open on it: Sofia picks the lines that say why and
 *  sends them to the agent, who adds what was missing, pushes, and deploys the branch again until it is live. */
export function deployFixScene(): Scene {
  const deploys: DeployState = { targets: LEDGER_TARGETS, environments: LEDGER_ENVIRONMENTS, started: [FAILED_DEPLOY] }
  const show = (changes: { latest: Deployment; live?: Deployment }) => {
    const changed = <T extends { id: string }>(items: T[]) =>
      items.map((each) => (each.id === FAILED_ENVIRONMENT.id ? { ...each, ...changes } : each))
    deploys.targets = changed(deploys.targets)
    deploys.environments = changed(deploys.environments)
  }
  show({ latest: FAILED_DEPLOY })

  const again: DeploymentDetail = {
    ...FAILED_DEPLOY,
    id: 'deploy-ldg-106-fixed',
    commit_sha: 'd02c7a9',
    commit_message: 'Add recharts, which the chart draws with',
    state: 'running',
    stage: 'download',
    stage_service: '',
    error: '',
    trigger: 'push',
    finished_at: null,
    log: '',
    log_cursor: 0,
  }
  const deployAgain = () => {
    const started = { ...again, created_at: new Date().toISOString() }
    show({ latest: started })
    playDeploy(deploys, started, (live) => show({ latest: live, live }))
  }

  const spec = overdueViewSpec(SESSION)
  const scene = liveTurnScene({
    chatId: SESSION,
    owner: { task_id: null, session_id: SESSION },
    spec: {
      ...spec,
      turns: [...spec.turns.slice(0, 1), CHART_TURN, { asked: 'Fix this.', at: '09:30', state: 'running', steps: [] }],
    },
    steps: DEPLOY_FIX_STEPS,
    outputs: DEPLOY_FIX_OUTPUTS,
    waits: { [DEPLOY_CALL]: { start: deployAgain, ms: deployMs(again) + 600 } },
  })
  return { ...scene, deploys }
}

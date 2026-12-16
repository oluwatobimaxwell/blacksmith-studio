import type { DeploymentDetail } from '@blacksmith/api'
import { LEDGER_ENVIRONMENTS } from '../ledger/environments'
import { LEDGER_TARGETS } from '../ledger/infrastructure/targets'
import { playDeploy } from './play-deploy'
import type { DeployState, Scene } from './scene'

/** What pressing Deploy on each environment deploys: production takes what staging runs; any other its own branch again. */
function deployedCommit(targetId: string) {
  const staging = LEDGER_TARGETS.find((each) => each.kind === 'staging')?.latest
  const target = LEDGER_TARGETS.find((each) => each.id === targetId)!
  return targetId === 'env-production' && staging ? staging : target.latest!
}

/** Infrastructures where Deploy runs for real: the deploy goes through its stages, its build log streams, and it ends
 *  live on its environment. */
export function deployScene(): Scene {
  const deploys: DeployState = {
    targets: LEDGER_TARGETS.map((each) => ({ ...each })),
    environments: LEDGER_ENVIRONMENTS,
    started: [],
  }
  return {
    deploys,
    onDeploy: (targetId) => {
      const index = deploys.targets.findIndex((each) => each.id === targetId)
      const target = deploys.targets[index]!
      const commit = deployedCommit(targetId)
      const deployment: DeploymentDetail = {
        ...commit,
        id: `deploy-${targetId}-live`,
        environment: targetId,
        state: 'running',
        stage: 'download',
        stage_service: '',
        trigger: 'button',
        started_by: 'Amara Okafor',
        url: target.latest?.url ?? commit.url,
        addresses: target.latest?.addresses ?? commit.addresses,
        machine_name: target.latest?.machine_name ?? commit.machine_name,
        created_at: new Date().toISOString(),
        finished_at: null,
        log: '',
        log_cursor: 0,
      }
      deploys.targets[index] = { ...target, latest: deployment }
      playDeploy(deploys, deployment, (live) => {
        deploys.targets[index] = { ...deploys.targets[index]!, latest: live, live }
      })
      return deployment
    },
  }
}

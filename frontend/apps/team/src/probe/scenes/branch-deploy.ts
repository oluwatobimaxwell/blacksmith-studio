import type { DeploymentDetail, Environment } from '@blacksmith/api'
import { LEDGER_ENVIRONMENTS } from '../ledger/environments'
import { LEDGER_TARGETS } from '../ledger/infrastructure/targets'
import { playDeploy } from './play-deploy'
import type { DeployState, Scene } from './scene'

const BRANCH = 'ldg-106'

/** LDG-106 before its branch was ever deployed: from its Preview, the branch is deployed, staging's data copied in, and
 *  its page goes live at its own address. */
export function branchDeployScene(): Scene {
  const feature = LEDGER_ENVIRONMENTS.find((each) => each.branch === BRANCH)!
  const deploys: DeployState = {
    targets: LEDGER_TARGETS,
    environments: LEDGER_ENVIRONMENTS.filter((each) => each !== feature),
    started: [],
  }
  return {
    deploys,
    onDeployBranch: () => {
      const deployment: DeploymentDetail = {
        ...feature.latest!,
        id: `deploy-${BRANCH}-first`,
        state: 'running',
        stage: 'download',
        stage_service: '',
        trigger: 'button',
        started_by: 'Sofia Lindqvist',
        created_at: new Date().toISOString(),
        finished_at: null,
        log: '',
        log_cursor: 0,
      }
      const environment: Environment = {
        ...feature,
        latest: deployment,
        live: null,
        runtime: { state: 'none', detail: '' },
      }
      deploys.environments = [...deploys.environments, environment]
      playDeploy(deploys, deployment, (live) => {
        deploys.environments = deploys.environments.map((each) =>
          each.id === feature.id ? { ...each, latest: live, live, runtime: feature.runtime } : each,
        )
      })
      return deployment
    },
  }
}

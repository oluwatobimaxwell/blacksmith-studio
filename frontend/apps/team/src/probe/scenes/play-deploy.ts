import type { DeploymentDetail } from '@blacksmith/api'
import { deployStages } from '../ledger/infrastructure/deploy-log'
import { play, type Beat } from './play'
import { pushDeploy, pushDeployLog } from './server-events'
import type { DeployState } from './scene'

/** How long between one line of the build log and the next. */
const LINE_MS = 260
/** How long a stage holds before its first line. */
const STAGE_MS = 700
/** How long before its first stage, and after its last line until it is live. */
const START_MS = 300
const END_MS = 900

/** How long a deploy takes to run to its end. */
export function deployMs(deployment: DeploymentDetail): number {
  return deployStages(deployment).reduce((ms, { lines }) => ms + STAGE_MS + lines.length * LINE_MS, START_MS + END_MS)
}

/** Runs a deploy the scene started to its end: through its stages, its build log streaming on its channel, each change
 *  said on the project's, then `onLive` with it as it ended. */
export function playDeploy(
  deploys: DeployState,
  started: DeploymentDetail,
  onLive: (deployment: DeploymentDetail) => void,
) {
  let deployment = started
  deploys.started.push(deployment)
  const keep = () => {
    deploys.started[deploys.started.findIndex((each) => each.id === deployment.id)] = deployment
  }
  const update = (changes: Partial<DeploymentDetail>) => {
    deployment = { ...deployment, ...changes }
    keep()
    pushDeploy(deployment)
  }
  const appendLine = (line: string) => {
    const text = deployment.log ? `\n${line}` : line
    const at = deployment.log_cursor
    deployment = { ...deployment, log: deployment.log + text, log_cursor: at + text.length }
    keep()
    pushDeployLog(deployment.id, { action: 'appended', at, cursor: deployment.log_cursor, text })
  }
  const stages = deployStages(deployment).flatMap(({ stage, service, lines }): Beat[] => [
    [STAGE_MS, () => update({ stage, stage_service: service })],
    ...lines.map((line): Beat => [LINE_MS, () => appendLine(line)]),
  ])
  play([
    [START_MS, () => pushDeploy(deployment)],
    ...stages,
    [
      END_MS,
      () => {
        update({ state: 'succeeded', stage: '', stage_service: '', finished_at: new Date().toISOString() })
        onLive(deployment)
      },
    ],
  ])
}

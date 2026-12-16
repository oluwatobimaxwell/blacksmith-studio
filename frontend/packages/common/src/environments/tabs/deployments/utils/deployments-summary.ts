import pluralize from 'pluralize'
import type { Deployment } from '@blacksmith/api'
import { formatDuration } from '../../../../utils/format-duration'
import { deploymentDuration } from '../../../utils/deployment-duration'

/** Every deploy to an environment in a heading and a line: how many there have been, how many went live and failed,
 *  and how long the half that went live fastest took. */
export function deploymentsSummary(deployments: Deployment[]): { title: string; line: string } {
  const live = deployments.filter((each) => each.state === 'succeeded')
  const failed = deployments.filter((each) => each.state === 'failed').length
  const durations = live
    .map(deploymentDuration)
    .filter((each): each is number => each !== null)
    .sort((a, b) => a - b)
  const median = durations.length ? durations[Math.floor((durations.length - 1) / 2)] : null
  const parts = [
    `${live.length} went live`,
    failed > 0 ? `${failed} failed` : null,
    median !== null && median !== undefined ? `half went live within ${formatDuration(median)}` : null,
  ]
  return { title: pluralize('deploy', deployments.length, true), line: parts.filter(Boolean).join(' · ') }
}

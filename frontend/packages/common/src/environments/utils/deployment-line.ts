import type { Deployment } from '@blacksmith/api'
import { shortSha } from '../../previews/utils'
import { formatDuration } from '../../utils/format-duration'
import { deploymentDuration } from './deployment-duration'
import { deploymentGlance } from './deployment-glance'

/** A deploy's facts as one quiet line, on its own page: "abc1234 on main · 2 hours ago · by Ada · took 1 min 40s". */
export function deploymentLine(deployment: Deployment): string {
  const duration = deploymentDuration(deployment)
  return [
    [shortSha(deployment.commit_sha), deployment.branch && `on ${deployment.branch}`].filter(Boolean).join(' '),
    deploymentGlance(deployment),
    duration !== null && `took ${formatDuration(duration)}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

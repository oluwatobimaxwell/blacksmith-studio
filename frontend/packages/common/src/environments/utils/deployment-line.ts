import type { Deployment } from '@blacksmith/api'
import { shortSha } from '../../previews/utils'
import { formatDuration } from '../../utils/format-duration'
import { formatRelativeTime } from '../../utils/format-relative-time'
import { deploymentDuration } from './deployment-duration'
import { deploymentSource } from './deployment-source'

/** "By Ada" as it reads mid-line: "by Ada". */
function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

/** A deploy's facts as one quiet line: "abc1234 on main · 2 hours ago · by Ada · took 1 min 40s". `withWhen` false
 *  leaves out when, for a list already grouped by day. */
export function deploymentLine(deployment: Deployment, withWhen = true): string {
  const duration = deploymentDuration(deployment)
  return [
    [shortSha(deployment.commit_sha), deployment.branch && `on ${deployment.branch}`].filter(Boolean).join(' '),
    withWhen && formatRelativeTime(deployment.created_at),
    lowerFirst(deploymentSource(deployment)),
    duration !== null && `took ${formatDuration(duration)}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

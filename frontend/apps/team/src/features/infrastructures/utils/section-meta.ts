import type { DeployTarget } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common'
import { shortSha } from '@blacksmith/common/previews'

/** The line under a page's row in the sidebar: on Deployments, the newest deploy by its commit and how long ago, or
 *  that there is none yet; on Settings, the branch it deploys. None for a page with nothing to add. */
export function sectionMeta(segment: string, environment: Pick<DeployTarget, 'latest' | 'branch'>): string | undefined {
  if (segment === 'deployments') {
    const { latest } = environment
    return latest
      ? [shortSha(latest.commit_sha), formatRelativeTime(latest.created_at)].filter(Boolean).join(' · ')
      : 'None yet'
  }
  if (segment === 'settings' && environment.branch) return `Deploys ${environment.branch}`
  return undefined
}

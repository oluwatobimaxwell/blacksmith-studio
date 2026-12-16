import type { DeployTarget } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common'
import { servedStatus } from '@blacksmith/common/environments'
import type { PreviewStatus } from '@blacksmith/common/previews'

/** One branch's feature environment as its row reads: the branch, how it stands, where it is served, and since when. */
export interface FeatureEnvironmentRow {
  id: string
  branch: string
  status: PreviewStatus
  url: string
  when: string
}

const newestDeploy = (environment: DeployTarget) => environment.latest ?? environment.live
const deployedAt = (environment: DeployTarget) => newestDeploy(environment)?.created_at ?? ''

/** The branches' feature environments, the newest deployed first. */
export function featureEnvironmentRows(environments: DeployTarget[]): FeatureEnvironmentRow[] {
  return environments
    .filter((environment) => environment.kind === 'feature')
    .sort((a, b) => deployedAt(b).localeCompare(deployedAt(a)))
    .map((environment) => ({
      id: environment.id,
      branch: environment.branch || newestDeploy(environment)?.branch || environment.name,
      status: servedStatus(environment),
      url: environment.live?.url ?? '',
      when: deployedAt(environment) ? formatRelativeTime(deployedAt(environment)) : 'Never deployed',
    }))
}

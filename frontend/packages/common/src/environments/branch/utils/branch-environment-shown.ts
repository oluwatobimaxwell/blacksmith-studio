import type { Environment } from '@blacksmith/api'
import type { PreviewStatus } from '../../../previews/utils'
import { servedStatus } from '../../utils/environment-health'

/** A branch's feature environment as a list row shows it: how it stands, and where to visit it. */
export interface BranchEnvironmentShown {
  status: PreviewStatus
  /** Empty while nothing of it is live. */
  url: string
}

export function branchEnvironmentShown(environment: Environment): BranchEnvironmentShown {
  return { status: servedStatus(environment), url: environment.live?.url ?? '' }
}

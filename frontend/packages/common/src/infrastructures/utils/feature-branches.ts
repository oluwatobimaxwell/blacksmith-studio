import type { Environment } from '@blacksmith/api'
import {
  branchEnvironmentShown,
  type BranchEnvironmentShown,
} from '../../environments/branch/utils/branch-environment-shown'
import { isBranchEnvironment } from '../../environments/branch/utils/is-branch-environment'

/** One branch of the feature environment, as its Overview lists it. */
export interface FeatureBranch extends BranchEnvironmentShown {
  branch: string
  /** When it last deployed. */
  deployedAt: string
}

/** The feature environment's branches among the project's environments: those up first, then those taken down, each
 *  newest deploy first. */
export function featureBranches(environments: readonly Environment[] | undefined): FeatureBranch[] {
  const deployedAt = (each: Environment) => each.latest?.created_at ?? ''
  return (environments ?? [])
    .filter(isBranchEnvironment)
    .sort((a, b) => Number(!!a.taken_down_at) - Number(!!b.taken_down_at) || deployedAt(b).localeCompare(deployedAt(a)))
    .map((each) => ({ branch: each.branch, ...branchEnvironmentShown(each), deployedAt: deployedAt(each) }))
}

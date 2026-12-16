import type { Environment } from '@blacksmith/api'
import {
  branchEnvironmentOf,
  branchEnvironmentShown,
  type BranchEnvironmentShown,
} from '@blacksmith/common/environments'

/** The feature environment deployed from `branch`, as a pull request row shows it, if one is. */
export function branchEnvironment(
  branch: string,
  environments: readonly Environment[] | undefined,
): BranchEnvironmentShown | null {
  const found = branchEnvironmentOf(environments, branch)
  return found ? branchEnvironmentShown(found) : null
}

import type { Environment } from '@blacksmith/api'
import { isBranchEnvironment } from './is-branch-environment'

/** A branch's own record on the feature environment, among the project's; none before its first deploy. */
export function branchEnvironmentOf(
  environments: readonly Environment[] | undefined,
  branch: string,
): Environment | null {
  return (branch && environments?.find((each) => isBranchEnvironment(each) && each.branch === branch)) || null
}

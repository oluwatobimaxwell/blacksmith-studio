import type { Environment } from '@blacksmith/api'
import { servesBranches } from './serves-branches'

/** A branch's own record on the feature environment, among a project's environments. */
export function isBranchEnvironment(environment: Pick<Environment, 'kind' | 'branch'>): boolean {
  return servesBranches(environment.kind) && !!environment.branch
}

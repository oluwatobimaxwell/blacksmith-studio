import type { CheckResult } from '@blacksmith/api'
import { groupChecks, groupStatus } from './group-checks'

/** The checks in every group that did not all pass. */
export function unpassedChecks(checks: CheckResult[]): CheckResult[] {
  return groupChecks(checks).flatMap((group) => (groupStatus(group) === 'passed' ? [] : group.checks))
}

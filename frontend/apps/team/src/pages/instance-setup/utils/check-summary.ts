import type { CheckResult } from '@blacksmith/api'
import { groupChecks, groupStatus } from './group-checks'

/** The system check in one line: how many groups passed, and whether setup can go on. */
export function checkSummary(checks: CheckResult[]): string {
  const groups = groupChecks(checks)
  const passed = groups.filter((group) => groupStatus(group) === 'passed').length
  const counted = `${passed} of ${groups.length} groups passed.`
  if (checks.some((check) => check.blocks_setup))
    return `${counted} Fix the required checks that failed, then check again.`
  if (passed < groups.length)
    return `${counted} Every required check passes, so setup can go on. The rest turn features off until they are fixed.`
  return `${counted} The server is ready.`
}

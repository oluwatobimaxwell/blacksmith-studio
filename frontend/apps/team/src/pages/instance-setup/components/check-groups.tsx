import { RecordFrame } from '@blacksmith/ui-kit'
import type { CheckResult } from '@blacksmith/api'
import { groupChecks } from '../utils'
import { CheckGroupCard } from './check-group-card'

/** Every check, in its group's row of one list. */
export function CheckGroups({ checks }: { checks: CheckResult[] }) {
  return (
    <RecordFrame borderRadius="xl" overflow="hidden">
      {groupChecks(checks).map((group) => (
        <CheckGroupCard key={group.label} group={group} />
      ))}
    </RecordFrame>
  )
}
